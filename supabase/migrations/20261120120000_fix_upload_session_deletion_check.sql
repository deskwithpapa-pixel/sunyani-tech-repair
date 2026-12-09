-- Fix create_request_upload_session security regression
-- Migration 30 incorrectly created a two-argument overload and left the
-- three-argument function (used by all callers) without the pending-deletion check.
-- This migration removes the unintended two-argument function and replaces the
-- three-argument function with the correct version including the deletion check.

-- A. Remove the unintended two-argument overload created by Migration 30.
-- Do not use CASCADE; fail if database dependencies exist.
drop function if exists public.create_request_upload_session(inet, uuid);

-- B. Replace the three-argument function with correct behavior.
create or replace function public.create_request_upload_session(
  _client_ip inet,
  _user_id uuid,
  _deletion_secret_hash text
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
declare
  _token uuid;
begin
  -- Check the SUPPLIED _user_id for pending deletion (service_role context has no auth.uid())
  if exists (
    select 1 from private.deletion_status
    where user_id = _user_id
      and status in ('pending', 'auth_deletion_pending', 'database_completed')
  ) then
    raise exception 'Cannot create upload session while account deletion is pending';
  end if;

  if _client_ip is null then
    raise exception 'A trusted client address is required to create an upload session'
      using errcode = '22023';
  end if;

  if _deletion_secret_hash is null
    or _deletion_secret_hash !~ '^[0-9a-f]{64}$'
  then
    raise exception 'A valid deletion secret hash is required to create an upload session'
      using errcode = '22023';
  end if;

  -- Per-IP only. The Edge Function never forwards a client-supplied address,
  -- and there is no user-id or shared anonymous fallback.
  perform private.consume_upload_session_quota('ip:' || md5(host(_client_ip)));

  insert into private.request_upload_sessions (user_id, deletion_secret_hash)
  values (_user_id, _deletion_secret_hash)
  returning token into _token;

  return _token;
end;
$$;

-- C. Reaffirm service_role-only EXECUTE on the three-argument signature.
revoke all on function public.create_request_upload_session(inet, uuid, text)
  from public, anon, authenticated, service_role;
grant execute on function public.create_request_upload_session(inet, uuid, text) to service_role;