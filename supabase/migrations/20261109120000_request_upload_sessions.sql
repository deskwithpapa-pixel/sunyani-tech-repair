create schema if not exists private;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists private.request_upload_sessions (
  token uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '1 hour'),
  consumed_at timestamptz,
  constraint request_upload_sessions_expiry_after_creation check (expires_at > created_at)
);

create index if not exists request_upload_sessions_expires_at_idx
  on private.request_upload_sessions (expires_at);

alter table private.request_upload_sessions enable row level security;

revoke all on table private.request_upload_sessions from public, anon, authenticated;
grant all on table private.request_upload_sessions to service_role;

create or replace function public.create_request_upload_session()
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
declare
  _token uuid;
begin
  insert into private.request_upload_sessions (user_id)
  values (auth.uid())
  returning token into _token;

  return _token;
end;
$$;

revoke all on function public.create_request_upload_session() from public, anon, authenticated, service_role;
grant execute on function public.create_request_upload_session() to anon, authenticated;

create or replace function public.validate_request_upload_object(
  _bucket_id text,
  _object_name text
)
returns boolean
language plpgsql
stable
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
    return _uid is not null and _session_user = _uid;
  end if;

  return _uid is null and _role = 'anon';
end;
$$;

revoke all on function public.validate_request_upload_object(text, text) from public, anon, authenticated, service_role;
grant execute on function public.validate_request_upload_object(text, text) to anon, authenticated;

create or replace function private.consume_request_upload_session(_image_urls text[])
returns void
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
begin
  if _image_urls is null or cardinality(_image_urls) = 0 then
    return;
  end if;

  if exists (
    select 1
    from unnest(_image_urls) as u(image_path)
    where image_path is null
      or length(image_path) > 255
      or image_path !~ '^[A-Za-z0-9_-][A-Za-z0-9._/-]*$'
      or image_path ~ '(^/|/$|//|(^|/)\.\.?(/|$))'
      or position(':' in image_path) > 0
      or position('/' in image_path) = 0
  ) then
    raise exception 'Each image reference must be a valid request attachment object path';
  end if;

  _token_text := split_part(_image_urls[1], '/', 1);

  if _token_text !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    raise exception 'Each image reference must belong to a valid upload session';
  end if;

  if exists (
    select 1
    from unnest(_image_urls) as u(image_path)
    where split_part(image_path, '/', 1) <> _token_text
  ) then
    raise exception 'All images must belong to the same upload session';
  end if;

  _token := _token_text::uuid;

  select s.user_id, s.expires_at, s.consumed_at
  into _session_user, _expires_at, _consumed_at
  from private.request_upload_sessions s
  where s.token = _token
  for update;

  if not found then
    raise exception 'Upload session is invalid';
  end if;

  if _consumed_at is not null then
    raise exception 'Upload session has already been used';
  end if;

  if _expires_at <= now() then
    raise exception 'Upload session has expired';
  end if;

  if _session_user is not null then
    if _uid is null or _session_user <> _uid then
      raise exception 'Upload session does not belong to this user';
    end if;
  else
    if _uid is not null or _role <> 'anon' then
      raise exception 'Upload session is not valid for this user';
    end if;
  end if;

  if exists (
    select 1
    from unnest(_image_urls) as u(image_path)
    where not exists (
      select 1
      from storage.objects o
      where o.bucket_id = 'request-attachments'
        and o.name = image_path
    )
  ) then
    raise exception 'Each image reference must point to an uploaded request attachment';
  end if;

  update private.request_upload_sessions
  set consumed_at = now()
  where token = _token
    and consumed_at is null;

  if not found then
    raise exception 'Upload session has already been used';
  end if;
end;
$$;

revoke all on function private.consume_request_upload_session(text[]) from public, anon, authenticated;
grant execute on function private.consume_request_upload_session(text[]) to service_role;

update storage.buckets
set public = false
where id = 'request-attachments';

drop policy if exists "Request attachments public read" on storage.objects;
drop policy if exists "Anyone can upload request photos" on storage.objects;
drop policy if exists "Request photos require valid upload session" on storage.objects;

create policy "Request photos require valid upload session"
on storage.objects for insert
to anon, authenticated
with check (
  bucket_id = 'request-attachments'
  and public.validate_request_upload_object(bucket_id, name)
);

-- Customer read/delete access for their own unconsumed upload session is
-- defined in 20261109120002_upload_session_hardening.sql. It must go through a
-- SECURITY DEFINER helper because anon/authenticated have no USAGE on the
-- private schema and therefore cannot reference request_upload_sessions
-- directly from a storage policy expression.

create or replace function public.submit_repair_request(
  _customer_name text,
  _phone text,
  _email text default null,
  _device_brand text default null,
  _device_model text default null,
  _issue text default null,
  _description text default null,
  _preferred_date date default null,
  _image_urls text[] default null
)
returns table(tracking_code text)
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  _uid uuid := auth.uid();
  _code text;
begin
  if coalesce(length(trim(_customer_name)), 0) = 0 or coalesce(length(trim(_phone)), 0) = 0 then
    raise exception 'Name and phone are required';
  end if;
  if coalesce(length(trim(_device_brand)), 0) = 0 or coalesce(length(trim(_device_model)), 0) = 0 or coalesce(length(trim(_issue)), 0) = 0 then
    raise exception 'Device brand, model and issue are required';
  end if;
  if coalesce(array_length(_image_urls, 1), 0) > 5 then
    raise exception 'Maximum 5 images allowed';
  end if;
  if _image_urls is not null and exists (
    select 1 from unnest(_image_urls) as u(image_path)
    where image_path is null
      or length(image_path) > 255
      or image_path !~ '^[A-Za-z0-9_-][A-Za-z0-9._/-]*$'
      or image_path ~ '(^/|/$|//|(^|/)\.\.?(/|$))'
      or position(':' in image_path) > 0
  ) then
    raise exception 'Each image reference must be a valid request attachment object path';
  end if;
  _code := 'RP-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  insert into public.repair_requests (user_id, tracking_code, customer_name, phone, email, device_brand, device_model, issue, description, preferred_date, image_urls)
  values (_uid, _code, left(trim(_customer_name), 100), left(trim(_phone), 20), left(nullif(trim(_email), ''), 255), left(trim(_device_brand), 100), left(trim(_device_model), 100), left(trim(_issue), 200), left(nullif(trim(_description), ''), 2000), _preferred_date, _image_urls);
  perform private.consume_request_upload_session(_image_urls);
  return query select _code;
end;
$$;

create or replace function public.submit_trade_in_request(
  _customer_name text,
  _phone text,
  _email text default null,
  _device_brand text default null,
  _device_model text default null,
  _storage text default null,
  _condition text default null,
  _accessories text default null,
  _faults text default null,
  _image_urls text[] default null
)
returns table(tracking_code text)
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  _uid uuid := auth.uid();
  _code text;
begin
  if coalesce(length(trim(_customer_name)), 0) = 0 or coalesce(length(trim(_phone)), 0) = 0 then
    raise exception 'Name and phone are required';
  end if;
  if coalesce(length(trim(_device_brand)), 0) = 0 or coalesce(length(trim(_device_model)), 0) = 0 or coalesce(length(trim(_condition)), 0) = 0 then
    raise exception 'Device brand, model and condition are required';
  end if;
  if coalesce(array_length(_image_urls, 1), 0) > 5 then
    raise exception 'Maximum 5 images allowed';
  end if;
  if _image_urls is not null and exists (
    select 1 from unnest(_image_urls) as u(image_path)
    where image_path is null
      or length(image_path) > 255
      or image_path !~ '^[A-Za-z0-9_-][A-Za-z0-9._/-]*$'
      or image_path ~ '(^/|/$|//|(^|/)\.\.?(/|$))'
      or position(':' in image_path) > 0
  ) then
    raise exception 'Each image reference must be a valid request attachment object path';
  end if;
  _code := 'TI-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  insert into public.trade_in_requests (user_id, tracking_code, customer_name, phone, email, device_brand, device_model, storage, condition, accessories, faults, image_urls)
  values (_uid, _code, left(trim(_customer_name), 100), left(trim(_phone), 20), left(nullif(trim(_email), ''), 255), left(trim(_device_brand), 100), left(trim(_device_model), 100), left(nullif(trim(_storage), ''), 50), left(trim(_condition), 100), left(nullif(trim(_accessories), ''), 500), left(nullif(trim(_faults), ''), 2000), _image_urls);
  perform private.consume_request_upload_session(_image_urls);
  return query select _code;
end;
$$;

create or replace function public.submit_sell_request(
  _customer_name text,
  _phone text,
  _email text default null,
  _device_brand text default null,
  _device_model text default null,
  _storage text default null,
  _condition text default null,
  _asking_price numeric default null,
  _faults text default null,
  _image_urls text[] default null
)
returns table(tracking_code text)
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  _uid uuid := auth.uid();
  _code text;
begin
  if coalesce(length(trim(_customer_name)), 0) = 0 or coalesce(length(trim(_phone)), 0) = 0 then
    raise exception 'Name and phone are required';
  end if;
  if coalesce(length(trim(_device_brand)), 0) = 0 or coalesce(length(trim(_device_model)), 0) = 0 or coalesce(length(trim(_condition)), 0) = 0 then
    raise exception 'Device brand, model and condition are required';
  end if;
  if _asking_price is not null and (_asking_price <= 0 or _asking_price > 1000000) then
    raise exception 'Asking price must be between 1 and 1,000,000';
  end if;
  if coalesce(array_length(_image_urls, 1), 0) > 5 then
    raise exception 'Maximum 5 images allowed';
  end if;
  if _image_urls is not null and exists (
    select 1 from unnest(_image_urls) as u(image_path)
    where image_path is null
      or length(image_path) > 255
      or image_path !~ '^[A-Za-z0-9_-][A-Za-z0-9._/-]*$'
      or image_path ~ '(^/|/$|//|(^|/)\.\.?(/|$))'
      or position(':' in image_path) > 0
  ) then
    raise exception 'Each image reference must be a valid request attachment object path';
  end if;
  _code := 'SL-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  insert into public.sell_requests (user_id, tracking_code, customer_name, phone, email, device_brand, device_model, storage, condition, asking_price, faults, image_urls)
  values (_uid, _code, left(trim(_customer_name), 100), left(trim(_phone), 20), left(nullif(trim(_email), ''), 255), left(trim(_device_brand), 100), left(trim(_device_model), 100), left(nullif(trim(_storage), ''), 50), left(trim(_condition), 100), _asking_price, left(nullif(trim(_faults), ''), 2000), _image_urls);
  perform private.consume_request_upload_session(_image_urls);
  return query select _code;
end;
$$;

revoke all on function public.submit_repair_request(text, text, text, text, text, text, text, date, text[]) from public, anon, authenticated, service_role;
revoke all on function public.submit_trade_in_request(text, text, text, text, text, text, text, text, text, text[]) from public, anon, authenticated, service_role;
revoke all on function public.submit_sell_request(text, text, text, text, text, text, text, numeric, text, text[]) from public, anon, authenticated, service_role;

grant execute on function public.submit_repair_request(text, text, text, text, text, text, text, date, text[]) to anon, authenticated;
grant execute on function public.submit_trade_in_request(text, text, text, text, text, text, text, text, text, text[]) to anon, authenticated;
grant execute on function public.submit_sell_request(text, text, text, text, text, text, text, numeric, text, text[]) to anon, authenticated;
