-- Transaction-safe quota enforcement for request-attachment uploads.
--
-- Problem: the storage-api commits customer uploads as service_role with
-- bypassrls, so the INSERT policy's WITH CHECK (and the incrementing
-- validator inside it) never runs for the committed row. The visible symptom
-- is that uploaded_count stays 0 after real Storage API uploads.
--
-- Fix:
--   1. public.validate_request_upload_object() becomes read-only
--      (authorization only) so RLS policies never mutate session state.
--   2. A BEFORE INSERT trigger on storage.objects enforces session validity,
--      deletion claims, and the 5-object quota in the same transaction as the
--      insert, for every role (including service_role and postgres, which
--      bypass row level security).
--
-- The trigger serializes concurrent uploads with FOR UPDATE on the session
-- row, the same lock release_request_upload_slot(),
-- consume_request_upload_session(), and the deletion-claim functions take, so
-- uploads, releases, submissions, and finalize jobs share one lock order.
--
-- Ownership is intentionally NOT re-checked in the trigger: the committed
-- storage-api insert runs as service_role without the customer's JWT, and the
-- storage-api always gates uploads through a caller-scoped pre-flight insert
-- that does run the RLS policy. Direct service_role / postgres inserts are
-- trusted-admin access by platform design.

-- ---------------------------------------------------------------------------
-- 1. Read-only authorization validator used by the INSERT policy.
--    Same checks as the previous incrementing version (plus the deletion
--    claim check), without mutating uploaded_count.
-- ---------------------------------------------------------------------------

create or replace function public.validate_request_upload_object(_bucket_id text, _object_name text)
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

  if private.has_active_deletion_claim(_token) then
    return false;
  end if;

  if _session_user is not null then
    if _uid is null or _session_user <> _uid then
      return false;
    end if;
  elsif _uid is not null or _role <> 'anon' then
    return false;
  end if;

  return true;
end;
$$;

revoke all on function public.validate_request_upload_object(text, text) from public, anon, authenticated, service_role;
grant execute on function public.validate_request_upload_object(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. BEFORE INSERT trigger enforcing the quota transactionally.
--    Raises SQLSTATE 42501 so the storage-api maps failures to a 403 with
--    the trigger's own message.
-- ---------------------------------------------------------------------------

create or replace function private.enforce_request_upload_quota()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  _token_text text;
  _token uuid;
  _session_user uuid;
  _expires_at timestamptz;
  _consumed_at timestamptz;
  _new_count integer;
begin
  if new.bucket_id is distinct from 'request-attachments' then
    return new;
  end if;

  if new.name is null
    or length(new.name) > 255
    or new.name !~ '^[A-Za-z0-9_-][A-Za-z0-9._/-]*$'
    or new.name ~ '(^/|/$|//|(^|/)\.\.?(/|$))'
    or position(':' in new.name) > 0
    or position('/' in new.name) = 0
  then
    raise exception 'Object path must be a valid request attachment path'
      using errcode = '42501';
  end if;

  _token_text := split_part(new.name, '/', 1);

  if _token_text !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    raise exception 'Object path must start with an upload session token'
      using errcode = '42501';
  end if;

  _token := _token_text::uuid;

  select s.user_id, s.expires_at, s.consumed_at
  into _session_user, _expires_at, _consumed_at
  from private.request_upload_sessions s
  where s.token = _token
  for update;

  if not found then
    raise exception 'Upload session is invalid'
      using errcode = '42501';
  end if;

  if _consumed_at is not null then
    raise exception 'Upload session has already been used'
      using errcode = '42501';
  end if;

  if _expires_at <= now() then
    raise exception 'Upload session has expired'
      using errcode = '42501';
  end if;

  if private.has_active_deletion_claim(_token) then
    raise exception 'Upload session has an active deletion claim'
      using errcode = '42501';
  end if;

  update private.request_upload_sessions s
  set uploaded_count = s.uploaded_count + 1
  where s.token = _token
    and s.consumed_at is null
    and s.uploaded_count < 5
  returning s.uploaded_count into _new_count;

  if _new_count is null then
    raise exception 'Upload session is full'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_request_upload_quota() from public, anon, authenticated, service_role;

drop trigger if exists enforce_request_upload_quota on storage.objects;

create trigger enforce_request_upload_quota
before insert on storage.objects
for each row execute function private.enforce_request_upload_quota();

-- ---------------------------------------------------------------------------
-- 3. Refresh the INSERT policy to the read-only validator.
-- ---------------------------------------------------------------------------

drop policy if exists "Request photos require valid upload session" on storage.objects;

create policy "Request photos require valid upload session"
on storage.objects
for insert
to anon, authenticated
with check (
  bucket_id = 'request-attachments'
  and public.validate_request_upload_object(bucket_id, name)
);

-- ---------------------------------------------------------------------------
-- 4. Convergence: drop the never-deployed private validator variants that
--    the edited 20261111120000 migration references on disk. They are not
--    applied on this database, and the read-only public validator plus the
--    trigger replace them.
-- ---------------------------------------------------------------------------

drop function if exists private.validate_request_upload_object_with_claim_check(text, text);
drop function if exists private.validate_request_upload_object(text, text);

-- Reload the PostgREST schema cache so the new function shapes are visible.
notify pgrst, 'reload schema';
