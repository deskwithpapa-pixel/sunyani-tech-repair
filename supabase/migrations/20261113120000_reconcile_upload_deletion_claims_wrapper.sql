-- Service-role-only public wrapper for deletion-claim reconciliation.
--
-- The implementation remains private. This wrapper allows the scheduled
-- cleanup Edge Function to invoke it through PostgREST without exposing
-- the private deletion-claim table or function.

create or replace function public.reconcile_upload_deletion_claims()
returns table(
  reconciliation_start timestamptz,
  total_claims bigint,
  resolved bigint,
  still_pending bigint,
  stale bigint,
  errors text[]
)
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
begin
  return query
  select *
  from private.reconcile_upload_deletion_claims();
end;
$$;

revoke all on function public.reconcile_upload_deletion_claims()
  from public, anon, authenticated, service_role;

grant execute on function public.reconcile_upload_deletion_claims()
  to service_role;

-- Refresh the PostgREST schema cache.
notify pgrst, 'reload schema';