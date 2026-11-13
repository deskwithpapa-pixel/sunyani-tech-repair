-- Prevent upload abuse: 5 file limit, rate limiting
-- Secure session creation and cleanup

create table if not exists private.upload_rate_limits (
  ip_address inet primary key,
  last_attempt timestamptz default now()
);

-- Update validate_request_upload_object for 5 file limit and concurrency safety
create or replace function public.validate_request_upload_object(
  _bucket_id text,
  _object_name text
)
returns boolean
language plpgsql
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
  _file_count int;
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

  -- 5-file limit enforcement
  select count(*)
  into _file_count
  from storage.objects
  where bucket_id = 'request-attachments'
    and name like (_token::text || '/%');

  if _file_count >= 5 then
    return false;
  end if;

  if _session_user is not null then
    return _uid is not null and _session_user = _uid;
  end if;

  return _uid is null and _role = 'anon';
end;
$$;

-- Secure session creation with rate limiting
create or replace function public.create_request_upload_session()
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
declare
  _token uuid;
  _ip inet := inet_client_addr();
begin
  -- Rate limiting: 10 sessions per minute per IP
  insert into private.upload_rate_limits (ip_address, last_attempt)
  values (_ip, now())
  on conflict (ip_address) do update
  set last_attempt = now()
  where private.upload_rate_limits.last_attempt < (now() - interval '6 seconds');

  if not found then
      raise exception 'Rate limit exceeded. Please wait a moment.';
  end if;

  insert into private.request_upload_sessions (user_id)
  values (auth.uid())
  returning token into _token;

  return _token;
end;
$$;

-- Cleanup function
create or replace function private.cleanup_expired_upload_sessions()
returns void
language plpgsql
security definer
set search_path = pg_catalog, private, storage, pg_temp
as $$
declare
  _token record;
begin
  for _token in
    select token
    from private.request_upload_sessions
    where expires_at < now()
       or consumed_at < (now() - interval '1 hour')
  loop
    -- Delete files in storage
    delete from storage.objects
    where bucket_id = 'request-attachments'
      and name like (_token.token::text || '/%');

    -- Delete session
    delete from private.request_upload_sessions
    where token = _token.token;
  end loop;
end;
$$;
