-- Fix the row-count diagnostic in private.finalize_request_upload_deletion.
--
-- The applied definition declared the variable that receives
-- GET DIAGNOSTICS ... ROW_COUNT as boolean, so the `if _found = 0`
-- comparison failed at runtime with
-- `operator does not exist: boolean = integer` and every finalization
-- raised before it could record the durable deletion state.
--
-- This forward migration re-declares the variable as integer so the
-- intended exactly-once contract works again:
--   * finalizing the matching active claim succeeds exactly once,
--   * a retry or a claim id/object path mismatch raises
--     'Deletion claim not found or already finalized' instead of
--     silently reporting success,
--   * abandoned claims are still resolved from the actual storage state by
--     reconcile_upload_deletion_claims / cleanup_upload_deletion_claims,
--     which update the claim rows directly and are unaffected here.
--
-- The public wrapper from 20261111120002 delegates to this function at
-- runtime, so fixing the private definition fixes the PostgREST path.

create or replace function private.finalize_request_upload_deletion(
  _claim_id bigint,
  _object_path text,
  _object_existed boolean
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, private, storage, pg_temp
as $$
declare
  _found integer;
begin
  -- Finalize exactly the matching active claim. Matching on claim id,
  -- object path and finalized_at is null keeps the update single-shot:
  -- a mismatched or repeated finalization raises instead of silently
  -- reporting success.
  update private.request_upload_deletion_claims
  set finalized_at = now(),
      object_exists = _object_existed
  where id = _claim_id
    and finalized_at is null
    and object_path = _object_path;

  get diagnostics _found = row_count;

  if _found = 0 then
    raise exception 'Deletion claim not found or already finalized'
      using errcode = '22023';
  end if;
end;
$$;

revoke all on function private.finalize_request_upload_deletion(bigint, text, boolean)
  from public, anon, authenticated, service_role;
grant execute on function private.finalize_request_upload_deletion(bigint, text, boolean)
  to service_role;

-- Notify PostgREST to refresh its function cache
NOTIFY pgrst, 'reload schema';
