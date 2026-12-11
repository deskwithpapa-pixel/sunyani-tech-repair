-- Two fixes needed before account deletion can run.
-- Apply to STAGING (jjaienicmmsanokfyhxl) first.

-- 1. Retained registration acceptances must be allowed to lose their user_id,
--    otherwise detaching them violates policy_acceptances_subject_check.
alter table public.policy_acceptances
  drop constraint policy_acceptances_subject_check;
alter table public.policy_acceptances
  add constraint policy_acceptances_subject_check check (
    (context = 'registration' and order_id is null and order_reference is null)
    or (context = 'checkout' and order_reference is not null)
  );

-- 2. The server code reads public.deletion_status through the API, but the table
--    lives in the private schema. Expose a read-only view to service_role only.
create or replace view public.deletion_status
  with (security_invoker = true) as
  select id, user_id, status, requested_at, database_completed_at,
         auth_deleted_at, error_message
  from private.deletion_status;

revoke all on public.deletion_status from public, anon, authenticated, service_role;
grant usage on schema private to service_role;
grant select on public.deletion_status to service_role;

notify pgrst, 'reload schema';
