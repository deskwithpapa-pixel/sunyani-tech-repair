-- Upload session hardening (supersedes the interim remediation in
-- 20261109120001_remediate_upload_sessions.sql).
--
-- 1. Rate limiting uses the trusted request IP that PostgREST exposes through
--    the `request.headers` GUC (x-forwarded-for). The browser never supplies
--    the identifier. When the header is unavailable the bucket falls back to
--    the authenticated user id, and only unauthenticated callers without a
--    forwarded IP share a single `anon:unknown` bucket.
-- 2. Staff storage access on request-attachments is narrowed to SELECT.
-- 3. Direct deletion from storage.objects is removed; cleanup is delegated to
--    the cleanup-upload-sessions Edge Function via service-role-only RPCs.

-- ---------------------------------------------------------------------------
-- Rate limiting
-- ---------------------------------------------------------------------------

drop table if exists private.upload_rate_limits;

create table if not exists private.upload_session_attempts (
  id bigserial primary key,
  bucket_key text not null check (length(bucket_key) between 1 and 160),
  attempted_at timestamptz not null default now()
);

create index if not exists upload_session_attempts_bucket_idx
  on private.upload_session_attempts (bucket_key, attempted_at desc);

create index if not exists upload_session_attempts_time_idx
  on private.upload_session_attempts (attempted_at);

alter table private.upload_session_attempts enable row level security;

revoke all on table private.upload_session_attempts from public, anon, authenticated;
grant all on table private.upload_session_attempts to service_role;
grant all on sequence private.upload_session_attempts_id_seq to service_role;

-- Extracts the caller IP from the trusted PostgREST request headers.
-- Returns NULL when the header is missing or not a valid address.
create or replace function private.request_client_ip()
returns inet
language plpgsql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  _headers jsonb;
  _forwarded text;
  _candidate text;
begin
  begin
    _headers := current_setting('request.headers', true)::jsonb;
  exception
    when others then
      _headers := null;
  end;

  if _headers is null then
    return null;
  end if;

  _forwarded := _headers ->> 'x-forwarded-for';
  if _forwarded is null or btrim(_forwarded) = '' then
    return null;
  end if;

  _candidate := btrim(split_part(_forwarded, ',', 1));

  -- Strip an optional IPv4 port (e.g. "203.0.113.7:51234").
  if _candidate ~ '^\d{1,3}(\.\d{1,3}){3}:\d{1,5}$' then
    _candidate := split_part(_candidate, ':', 1);
  end if;

  begin
    return _candidate::inet;
  exception
    when others then
      return null;
  end;
end;
$$;

revoke all on function private.request_client_ip() from public, anon, authenticated;

-- Atomic sliding-window limiter. Ten session creations per rolling minute per
-- bucket, plus a global ceiling of 300 per rolling minute. Serialised per
-- bucket with an advisory lock so concurrent calls cannot over-admit.
create or replace function private.consume_upload_session_quota(_bucket_key text)
returns void
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
declare
  _window constant interval := interval '60 seconds';
  _per_bucket_limit constant integer := 10;
  _global_limit constant integer := 300;
  _now timestamptz := clock_timestamp();
  _bucket_count integer;
  _global_count integer;
begin
  if _bucket_key is null or length(_bucket_key) = 0 or length(_bucket_key) > 160 then
    raise exception 'Invalid upload session bucket' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('upload-session:' || _bucket_key, 0));

  delete from private.upload_session_attempts
  where attempted_at < _now - interval '10 minutes';

  select count(*)
  into _bucket_count
  from private.upload_session_attempts a
  where a.bucket_key = _bucket_key
    and a.attempted_at > _now - _window;

  if _bucket_count >= _per_bucket_limit then
    raise exception 'Too many upload sessions. Please wait a minute and try again.'
      using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('upload-session:global', 0));

  select count(*)
  into _global_count
  from private.upload_session_attempts a
  where a.attempted_at > _now - _window;

  if _global_count >= _global_limit then
    raise exception 'Too many upload sessions. Please wait a minute and try again.'
      using errcode = 'P0001';
  end if;

  insert into private.upload_session_attempts (bucket_key, attempted_at)
  values (_bucket_key, _now);
end;
$$;

revoke all on function private.consume_upload_session_quota(text) from public, anon, authenticated;

create or replace function public.create_request_upload_session()
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
declare
  _token uuid;
  _uid uuid := auth.uid();
  _ip inet := private.request_client_ip();
  _bucket_key text;
begin
  if _ip is not null then
    _bucket_key := 'ip:' || md5(host(_ip));
  elsif _uid is not null then
    _bucket_key := 'user:' || _uid::text;
  else
    _bucket_key := 'anon:unknown';
  end if;

  -- Raises before any session row is created, so a denied caller never
  -- receives a token.
  perform private.consume_upload_session_quota(_bucket_key);

  insert into private.request_upload_sessions (user_id)
  values (_uid)
  returning token into _token;

  return _token;
end;
$$;

revoke all on function public.create_request_upload_session() from public, anon, authenticated, service_role;
grant execute on function public.create_request_upload_session() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Per-session object limit (atomic)
-- ---------------------------------------------------------------------------

alter table private.request_upload_sessions
  add column if not exists uploaded_count integer not null default 0;

-- Backfill for sessions created before the counter existed.
update private.request_upload_sessions s
set uploaded_count = counts.total
from (
  select s2.token, count(o.id)::integer as total
  from private.request_upload_sessions s2
  left join storage.objects o
    on o.bucket_id = 'request-attachments'
   and o.name like s2.token::text || '/%'
  group by s2.token
) as counts
where counts.token = s.token;

-- Replaces the count(*) check from 20261109120001. The counter increment is an
-- atomic UPDATE, so two simultaneous uploads cannot both consume the fifth
-- slot. It also covers multi-row inserts, which a stable count(*) cannot see.
create or replace function public.validate_request_upload_object(
  _bucket_id text,
  _object_name text
)
returns boolean
language plpgsql
volatile
security definer
set search_path = pg_catalog, private, storage, pg_temp
as $$
declare
  _uid uuid := auth.uid();
  _role text := coalesce(auth.role(), 'anon');
  _token_text text;
  _token uuid;
  _session_user uuid;
  _expires_at timestamptz;
  _consumed_at timestamptz;
  _new_count integer;
begin
  if _bucket_id is distinct from 'request-attachments' then
    return false;
  end if;

  if _object_name is null
    or length(_object_name) > 255
    or _object_name !~ '^[A-Za-z0-9_-][A-Za-z0-9._/-]*$'
    or _object_name ~ '(^/|/$|//|(^|/)\.\.?(/|$))'
    or position(':' in _object_name) > 0
    or position('/' in _object_name) = 0
  then
    return false;
  end if;

  _token_text := split_part(_object_name, '/', 1);

  if _token_text !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    return false;
  end if;

  _token := _token_text::uuid;

  select s.user_id, s.expires_at, s.consumed_at
  into _session_user, _expires_at, _consumed_at
  from private.request_upload_sessions s
  where s.token = _token;

  if not found then
    return false;
  end if;

  if _consumed_at is not null or _expires_at <= now() then
    return false;
  end if;

  if _session_user is not null then
    if _uid is null or _session_user <> _uid then
      return false;
    end if;
  elsif _uid is not null or _role <> 'anon' then
    return false;
  end if;

  -- Atomic reservation of one of the five slots.
  update private.request_upload_sessions s
  set uploaded_count = s.uploaded_count + 1
  where s.token = _token
    and s.consumed_at is null
    and s.uploaded_count < 5
  returning s.uploaded_count into _new_count;

  return _new_count is not null;
end;
$$;

revoke all on function public.validate_request_upload_object(text, text) from public, anon, authenticated, service_role;
grant execute on function public.validate_request_upload_object(text, text) to anon, authenticated;

-- Recomputes the counter from Storage after a customer removes a photo, so a
-- removed object frees its slot. The value is derived from storage.objects, so
-- calling it without deleting anything cannot inflate the allowance.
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
begin
  if _object_name is null
    or length(_object_name) > 255
    or _object_name !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/'
  then
    return;
  end if;

  _token := split_part(_object_name, '/', 1)::uuid;

  select s.user_id, s.consumed_at
  into _session_user, _consumed_at
  from private.request_upload_sessions s
  where s.token = _token;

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

  update private.request_upload_sessions s
  set uploaded_count = (
    select count(*)::integer
    from storage.objects o
    where o.bucket_id = 'request-attachments'
      and o.name like s.token::text || '/%'
  )
  where s.token = _token
    and s.consumed_at is null;
end;
$$;

revoke all on function public.release_request_upload_slot(text) from public, anon, authenticated, service_role;
grant execute on function public.release_request_upload_slot(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Customer photo deletion (unconsumed sessions only)
-- ---------------------------------------------------------------------------

-- SECURITY DEFINER so the storage policy can consult private state without
-- granting schema usage to anon/authenticated.
create or replace function public.can_access_request_upload_object(
  _bucket_id text,
  _object_name text
)
returns boolean
language plpgsql
stable
security definer
set search_path = pg_catalog, private, pg_temp
as $$
declare
  _uid uuid := auth.uid();
  _role text := coalesce(auth.role(), 'anon');
  _session_user uuid;
  _consumed_at timestamptz;
begin
  if _bucket_id is distinct from 'request-attachments' then
    return false;
  end if;

  if _object_name is null
    or length(_object_name) > 255
    or _object_name !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/'
  then
    return false;
  end if;

  select s.user_id, s.consumed_at
  into _session_user, _consumed_at
  from private.request_upload_sessions s
  where s.token = split_part(_object_name, '/', 1)::uuid;

  if not found or _consumed_at is not null then
    return false;
  end if;

  if _session_user is not null then
    return _uid is not null and _session_user = _uid;
  end if;

  return _uid is null and _role = 'anon';
end;
$$;

revoke all on function public.can_access_request_upload_object(text, text) from public, anon, authenticated, service_role;
grant execute on function public.can_access_request_upload_object(text, text) to anon, authenticated;

drop policy if exists "Users can delete their own upload session photos" on storage.objects;
create policy "Users can delete their own upload session photos"
on storage.objects for delete
to anon, authenticated
using (
  bucket_id = 'request-attachments'
  and public.can_access_request_upload_object(bucket_id, name)
);

-- The Storage API issues DELETE ... RETURNING, which also evaluates SELECT
-- policies. Customers need read access to their own unconsumed objects so the
-- remove() call can succeed; submitted photos stay staff-only.
drop policy if exists "Users can read their own upload session photos" on storage.objects;
create policy "Users can read their own upload session photos"
on storage.objects for select
to anon, authenticated
using (
  bucket_id = 'request-attachments'
  and public.can_access_request_upload_object(bucket_id, name)
);

-- ---------------------------------------------------------------------------
-- Staff storage permissions: read-only
-- ---------------------------------------------------------------------------

drop policy if exists "Staff manage request photos" on storage.objects;
drop policy if exists "Staff read request photos" on storage.objects;

create policy "Staff read request photos"
on storage.objects for select
to authenticated
using (
  bucket_id = 'request-attachments'
  and (select public.has_permission(auth.uid(), 'manage_repairs'))
);

-- ---------------------------------------------------------------------------
-- Server-side cleanup support
-- ---------------------------------------------------------------------------

-- The interim cleanup function deleted rows from storage.objects directly.
drop function if exists private.cleanup_expired_upload_sessions();

-- Expired, unconsumed sessions whose objects are not referenced by any
-- submitted request. Never returns consumed sessions.
create or replace function public.get_expired_upload_sessions(_limit integer default 20)
returns table(token uuid, expires_at timestamptz)
language sql
stable
security definer
set search_path = pg_catalog, private, storage, public, pg_temp
as $$
  select s.token, s.expires_at
  from private.request_upload_sessions s
  where s.consumed_at is null
    and s.expires_at < now() - interval '5 minutes'
    and not exists (
      select 1
      from storage.objects o
      where o.bucket_id = 'request-attachments'
        and o.name like s.token::text || '/%'
        and (
          exists (
            select 1 from public.repair_requests r
            where r.image_urls is not null and o.name = any (r.image_urls)
          )
          or exists (
            select 1 from public.trade_in_requests t
            where t.image_urls is not null and o.name = any (t.image_urls)
          )
          or exists (
            select 1 from public.sell_requests l
            where l.image_urls is not null and o.name = any (l.image_urls)
          )
        )
    )
  order by s.expires_at
  limit greatest(1, least(coalesce(_limit, 20), 100));
$$;

revoke all on function public.get_expired_upload_sessions(integer) from public, anon, authenticated;
grant execute on function public.get_expired_upload_sessions(integer) to service_role;

-- Removes the session row only when no objects remain and the session is
-- still unconsumed. Returns false when the caller should retry later.
create or replace function public.finalize_upload_session_cleanup(_token uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, private, storage, pg_temp
as $$
declare
  _consumed_at timestamptz;
  _remaining integer;
begin
  if _token is null then
    return false;
  end if;

  select s.consumed_at
  into _consumed_at
  from private.request_upload_sessions s
  where s.token = _token
  for update;

  if not found or _consumed_at is not null then
    return false;
  end if;

  select count(*)
  into _remaining
  from storage.objects o
  where o.bucket_id = 'request-attachments'
    and o.name like _token::text || '/%';

  if _remaining > 0 then
    return false;
  end if;

  delete from private.request_upload_sessions
  where token = _token
    and consumed_at is null;

  return found;
end;
$$;

revoke all on function public.finalize_upload_session_cleanup(uuid) from public, anon, authenticated;
grant execute on function public.finalize_upload_session_cleanup(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Optional scheduling (pg_cron + pg_net + Vault)
-- ---------------------------------------------------------------------------

do $do$
declare
  _command text;
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron')
    and exists (select 1 from pg_extension where extname = 'pg_net')
    and exists (select 1 from pg_namespace where nspname = 'vault')
  then
    if exists (select 1 from vault.secrets where name = 'project_url')
      and exists (select 1 from vault.secrets where name = 'service_role_key')
    then
      _command := $cron$
        select net.http_post(
          url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
            || '/functions/v1/cleanup-upload-sessions',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')
          ),
          body := '{}'::jsonb,
          timeout_milliseconds := 30000
        );
      $cron$;

      if exists (select 1 from cron.job where jobname = 'cleanup-upload-sessions') then
        perform cron.unschedule('cleanup-upload-sessions');
      end if;

      perform cron.schedule('cleanup-upload-sessions', '*/30 * * * *', _command);
      raise notice 'Scheduled cleanup-upload-sessions every 30 minutes.';
    else
      raise notice 'cleanup-upload-sessions not scheduled: Vault secrets project_url and service_role_key are required.';
    end if;
  else
    raise notice 'cleanup-upload-sessions not scheduled: enable the pg_cron and pg_net extensions first.';
  end if;
exception
  when others then
    raise notice 'cleanup-upload-sessions scheduling skipped: %', sqlerrm;
end
$do$;
