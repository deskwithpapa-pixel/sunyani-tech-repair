-- Public wrapper functions for Edge Functions to call via PostgREST RPC.
--
-- PostgREST exposes only the public schema. Edge Functions must call these
-- public wrappers which then delegate to the private implementation.
--
-- Parameter order matches the Edge Function RPC call.

-- ---------------------------------------------------------------------------
-- 1. Public wrapper for begin_request_upload_deletion
-- ---------------------------------------------------------------------------

create or replace function public.begin_request_upload_deletion(
  _object_path text,
  _token uuid
)
returns bigint
language plpgsql
security definer
set search_path = pg_catalog, private, storage, pg_temp
as $$
begin
  return private.begin_request_upload_deletion(_token, _object_path);
end;
$$;

revoke all on function public.begin_request_upload_deletion(text, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.begin_request_upload_deletion(text, uuid)
  to service_role;

-- ---------------------------------------------------------------------------
-- 2. Public wrapper for finalize_request_upload_deletion
-- ---------------------------------------------------------------------------

create or replace function public.finalize_request_upload_deletion(
  _claim_id bigint,
  _object_path text,
  _object_existed boolean
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, private, storage, pg_temp
as $$
begin
  perform private.finalize_request_upload_deletion(_claim_id, _object_path, _object_existed);
end;
$$;

revoke all on function public.finalize_request_upload_deletion(bigint, text, boolean)
  from public, anon, authenticated, service_role;
grant execute on function public.finalize_request_upload_deletion(bigint, text, boolean)
  to service_role;

-- Notify PostgREST to refresh its function cache
NOTIFY pgrst, 'reload schema';
