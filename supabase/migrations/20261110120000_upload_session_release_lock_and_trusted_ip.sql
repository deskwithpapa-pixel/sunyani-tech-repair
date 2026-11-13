-- Upload session hardening follow-up (supersedes the release and session
-- creation behaviour in 20261109120002_upload_session_hardening.sql).
--
-- 1. release_request_upload_slot() now takes the session row lock *before* it
--    recounts storage.objects. The previous version put the count in the
--    UPDATE's SET expression, so the count came from the statement snapshot
--    taken before the row lock was granted. A reservation that committed while
--    the release waited was invisible to that snapshot, the release overwrote
--    the counter with a stale value, and a session could end up holding more
--    than five objects.
--
-- 2. Session creation moved behind the create-upload-session Edge Function.
--    The database no longer reads request.headers at all. PostgREST exposes the
--    browser-supplied X-Forwarded-For value, and its first hop is chosen by the
--    client, so it cannot be used as a per-IP rate-limit key. The Edge Function
--    derives the address from the ingress-set cf-connecting-ip header, verifies
--    the caller's JWT and passes the verified user id to the service-role-only
--    RPC below. If no trusted address is present the Edge Function fails closed;
--    there is no user-id or shared anonymous fallback.

-- ---------------------------------------------------------------------------
-- 1. Release serialises with reservations on the session row
-- ---------------------------------------------------------------------------

create or replace function public.release_request_upload_slot(_object_name text)
returns void
language plpgsql
security definer
set search_path = pg_catalog, private, storage, pg_temp
as $$
declare
  _uid uuid := auth.uid();
  _role text := coalesce(auth.role(), 'anon');
  _token uuid;
  _session_user uuid;
  _consumed_at timestamptz;
  _remaining integer;
begin
  if _object_name is null
    or length(_object_name) > 255
    or _object_name !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/'
  then
    return;
  end if;

  _token := split_part(_object_name, '/', 1)::uuid;

  -- Reserve operations update this same row, so FOR UPDATE waits for any
  -- in-flight reservation to commit (or roll back) before we read Storage.
  select s.user_id, s.consumed_at
  into _session_user, _consumed_at
  from private.request_upload_sessions s
  where s.token = _token
  for update;

  if not found or _consumed_at is not null then
    return;
  end if;

  if _session_user is not null then
    if _uid is null or _session_user <> _uid then
      return;
    end if;
  elsif _uid is not null or _role <> 'anon' then
    return;
  end if;

  -- Deliberately a separate statement. After the lock is granted this takes a
  -- fresh READ COMMITTED snapshot and therefore includes objects committed by
  -- the reservation we waited for. Do not inline this into the UPDATE's SET
  -- expression: that would reuse the pre-lock snapshot and reintroduce the
  -- stale-count race.
  select count(*)::integer
  into _remaining
  from storage.objects o
  where o.bucket_id = 'request-attachments'
    and o.name like _token::text || '/%';

  update private.request_upload_sessions s
  set uploaded_count = _remaining
  where s.token = _token
    and s.consumed_at is null;
end;
$$;

revoke all on function public.release_request_upload_slot(text) from public, anon, authenticated, service_role;
grant execute on function public.release_request_upload_slot(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Session creation is service-role only; the Edge Function supplies the
--    trusted client address and the verified owner.
-- ---------------------------------------------------------------------------

-- The old zero-argument RPC derived the rate-limit key from request.headers.
drop function if exists public.create_request_upload_session();

create or replace function public.create_request_upload_session(
  _client_ip inet,
  _user_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
declare
  _token uuid;
begin
  if _client_ip is null then
    raise exception 'A trusted client address is required to create an upload session'
      using errcode = '22023';
  end if;

  -- Per-IP only. The Edge Function never forwards a client-supplied address,
  -- and there is no user-id or shared anonymous fallback.
  perform private.consume_upload_session_quota('ip:' || md5(host(_client_ip)));

  insert into private.request_upload_sessions (user_id)
  values (_user_id)
  returning token into _token;

  return _token;
end;
$$;

revoke all on function public.create_request_upload_session(inet, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.create_request_upload_session(inet, uuid) to service_role;

-- The database-side header parser trusted the first X-Forwarded-For hop, which
-- the browser controls. Nothing calls it any more.
drop function if exists private.request_client_ip();
