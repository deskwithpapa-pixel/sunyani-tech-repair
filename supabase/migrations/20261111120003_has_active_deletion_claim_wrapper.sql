-- Public wrapper for has_active_deletion_claim.
--
-- 20261111120000 defined this wrapper in its final revision, but that
-- migration had already been applied to the database when the wrapper text
-- was added to the file, so the wrapper was never installed. This forward
-- migration installs the intended definition.
--
-- Edge Functions call the wrapper through PostgREST to confirm that a
-- session token currently holds an active (unfinalized) deletion claim.
-- It simply delegates to the private implementation, which is the only
-- place with access to private.request_upload_deletion_claims. Session
-- ownership and deletion-secret checks are enforced by the caller before
-- the claim is created, and consume_request_upload_session re-checks the
-- claim while holding the session row lock.

create or replace function public.has_active_deletion_claim(_token uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
begin
  return private.has_active_deletion_claim(_token);
end;
$$;

revoke all on function public.has_active_deletion_claim(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.has_active_deletion_claim(uuid)
  to service_role;

-- Notify PostgREST to refresh its function cache
NOTIFY pgrst, 'reload schema';
