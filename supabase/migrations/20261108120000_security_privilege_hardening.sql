-- Database security hardening migration
-- Addresses audit findings for default privileges associated with object-owner roles
--
-- Key fixes:
-- 1. GLOBAL default function EXECUTE revoked from PUBLIC, anon, authenticated for postgres
-- 2. PUBLIC schema defaults: revoke tables, sequences, functions from PUBLIC, anon, authenticated
-- 3. PRIVATE schema defaults: same revocations for postgres-created objects
-- 4. service_role retains necessary privileges for server-side operations
-- 5. Migration execution role defaults applied when different from postgres
-- 6. supabase_admin defaults excluded (Supabase-managed, cannot be altered by postgres)
--
-- PREREQUISITE: Migration execution role must have:
-- - SUPERUSER privileges, OR
-- - Be the target role (postgres or current_user)
--
-- If insufficient privilege, the migration FAILS with clear error explaining required authority.
-- No automatic role membership grants are performed.

-- -----------------------------------------------------------------------------
-- 1. POSTGRES ROLE - GLOBAL DEFAULT FUNCTION PRIVILEGES
-- -----------------------------------------------------------------------------
-- Revokes EXECUTE on ALL functions created by postgres from PUBLIC, anon, authenticated
-- This is GLOBAL (no IN SCHEMA clause) - affects all schemas

do $$
begin
  execute format('alter default privileges for role postgres revoke execute on functions from public, anon, authenticated');
exception when insufficient_privilege then
  raise exception 'Migration execution role lacks authority to alter default privileges for role postgres. Required: superuser privileges or be role postgres. Current role: %', current_user;
end $$;

-- -----------------------------------------------------------------------------
-- 2. POSTGRES ROLE - PUBLIC SCHEMA DEFAULT PRIVILEGES
-- -----------------------------------------------------------------------------

do $$
begin
  execute format('alter default privileges for role postgres in schema public revoke all on tables from public, anon, authenticated');
  execute format('alter default privileges for role postgres in schema public revoke all on sequences from public, anon, authenticated');
  execute format('alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated');
  execute format('alter default privileges for role postgres in schema public grant all on tables to service_role');
  execute format('alter default privileges for role postgres in schema public grant all on sequences to service_role');
  execute format('alter default privileges for role postgres in schema public grant execute on functions to service_role');
exception when insufficient_privilege then
  raise exception 'Migration execution role lacks authority to alter default privileges for role postgres in schema public. Required: superuser privileges or be role postgres. Current role: %', current_user;
end $$;

-- -----------------------------------------------------------------------------
-- 3. POSTGRES ROLE - PRIVATE SCHEMA DEFAULT PRIVILEGES
-- -----------------------------------------------------------------------------

do $$
begin
  execute format('alter default privileges for role postgres in schema private revoke all on tables from public, anon, authenticated');
  execute format('alter default privileges for role postgres in schema private revoke all on sequences from public, anon, authenticated');
  execute format('alter default privileges for role postgres in schema private revoke execute on functions from public, anon, authenticated');
  execute format('alter default privileges for role postgres in schema private grant all on tables to service_role');
  execute format('alter default privileges for role postgres in schema private grant all on sequences to service_role');
  execute format('alter default privileges for role postgres in schema private grant execute on functions to service_role');
exception when insufficient_privilege then
  raise exception 'Migration execution role lacks authority to alter default privileges for role postgres in schema private. Required: superuser privileges or be role postgres. Current role: %', current_user;
end $$;

-- -----------------------------------------------------------------------------
-- 4. SUPABASE_ADMIN DEFAULT PRIVILEGES - DOCUMENTATION
-- -----------------------------------------------------------------------------
-- These defaults are NOT altered by this migration.
--
-- EXPLANATION:
-- - supabase_admin is a reserved internal Supabase role
-- - postgres cannot alter supabase_admin defaults (not a member of that role)
-- - These defaults affect Supabase-managed objects and extensions
--
-- RUN-TIME INSPECTION QUERIES (execute manually after migration):
--
-- 1. Objects in public schema owned by supabase_admin:
-- SELECT n.nspname as schema_name, c.relname as object_name,
--        c.relkind as object_type, u.usename as owner_name
-- FROM pg_class c
-- JOIN pg_namespace n ON n.oid = c.relnamespace
-- JOIN pg_user u ON u.usesysid = c.relowner
-- WHERE u.usename = 'supabase_admin'
--   AND n.nspname = 'public'
--   AND c.relkind IN ('r', 'S', 'f')
-- ORDER BY c.relname;
--
-- 2. Extensions installed in public schema:
-- SELECT e.extname as extension_name, n.nspname as schema_name, e.extversion as version
-- FROM pg_extension e
-- JOIN pg_namespace n ON n.oid = e.extnamespace
-- WHERE n.nspname = 'public'
-- ORDER BY e.extname;

-- -----------------------------------------------------------------------------
-- 5. MIGRATION EXECUTION ROLE (current_user) - ONLY WHEN DIFFERENT FROM POSTGRES
-- -----------------------------------------------------------------------------

do $$
declare
  _role_name text := current_user;
begin
  if _role_name = 'postgres' or _role_name = 'supabase_admin' then
    raise notice 'Skipping current_user defaults: current_user is % (protected internal role)', _role_name;
  else
    -- GLOBAL: revoke EXECUTE on functions from PUBLIC, anon, authenticated
    execute format('alter default privileges for role %I revoke execute on functions from public, anon, authenticated', _role_name);

    -- PUBLIC SCHEMA
    execute format('alter default privileges for role %I in schema public revoke all on tables from public, anon, authenticated', _role_name);
    execute format('alter default privileges for role %I in schema public revoke all on sequences from public, anon, authenticated', _role_name);
    execute format('alter default privileges for role %I in schema public revoke execute on functions from public, anon, authenticated', _role_name);
    execute format('alter default privileges for role %I in schema public grant all on tables to service_role', _role_name);
    execute format('alter default privileges for role %I in schema public grant all on sequences to service_role', _role_name);
    execute format('alter default privileges for role %I in schema public grant execute on functions to service_role', _role_name);

    -- PRIVATE SCHEMA
    execute format('alter default privileges for role %I in schema private revoke all on tables from public, anon, authenticated', _role_name);
    execute format('alter default privileges for role %I in schema private revoke all on sequences from public, anon, authenticated', _role_name);
    execute format('alter default privileges for role %I in schema private revoke execute on functions from public, anon, authenticated', _role_name);
    execute format('alter default privileges for role %I in schema private grant all on tables to service_role', _role_name);
    execute format('alter default privileges for role %I in schema private grant all on sequences to service_role', _role_name);
    execute format('alter default privileges for role %I in schema private grant execute on functions to service_role', _role_name);
  end if;
exception when insufficient_privilege then
  raise exception 'Migration execution role lacks authority to alter default privileges for role %I. Required: superuser privileges or be role %I. Current role: %', _role_name, _role_name, current_user;
end $$;

-- -----------------------------------------------------------------------------
-- 6. EXISTING OBJECT PERMISSIONS (unchanged from original - only affects existing objects)
-- -----------------------------------------------------------------------------
-- These statements modify permissions on objects that ALREADY EXIST.
-- Default privileges (above) only affect FUTURE objects created after this migration.

revoke all on table
  public.profiles, public.user_roles, public.addresses, public.orders, public.order_items,
  public.policy_acceptances, public.referrals, public.affiliates, public.affiliate_clicks,
  public.affiliate_commissions, public.admin_activity, public.wishlist_items
from public, anon;

revoke all on table public.orders from authenticated;
grant select on table public.orders to authenticated;
grant update (status, payment_status) on table public.orders to authenticated;

revoke all on table public.order_items from authenticated;
grant select on table public.order_items to authenticated;

revoke all on table public.repair_requests, public.trade_in_requests, public.sell_requests from public, anon, authenticated;
grant select on table public.repair_requests, public.trade_in_requests, public.sell_requests to authenticated;
grant update (status, admin_notes) on table public.repair_requests to authenticated;
grant update (status, admin_notes) on table public.trade_in_requests to authenticated;
grant update (status, admin_notes) on table public.sell_requests to authenticated;

revoke all on table public.contact_messages from public, anon, authenticated;
grant insert on table public.contact_messages to anon, authenticated;
grant select on table public.contact_messages to authenticated;
grant update (is_handled) on table public.contact_messages to authenticated;

revoke insert, update, delete on table public.categories, public.products, public.reviews from public, anon;
revoke truncate, references, trigger on all tables in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;
grant all on all sequences in schema public to service_role;

-- -----------------------------------------------------------------------------
-- 7. FUNCTION PERMISSIONS (unchanged from original - only affects existing functions)
-- -----------------------------------------------------------------------------

do $$
declare
  fn regprocedure;
begin
  for fn in
    select p.oid::regprocedure
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('submit_repair_request', 'submit_trade_in_request', 'submit_sell_request')
  loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', fn);
  end loop;
end $$;

grant execute on function public.submit_repair_request(text, text, text, text, text, text, text, date, text[]) to anon, authenticated;
grant execute on function public.submit_trade_in_request(text, text, text, text, text, text, text, text, text, text[]) to anon, authenticated;
grant execute on function public.submit_sell_request(text, text, text, text, text, text, text, numeric, text, text[]) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 8. UPLOAD SESSION MIGRATION COMPATIBILITY
-- -----------------------------------------------------------------------------
-- This migration does NOT modify permissions for upload-session functions:
--   - public.create_request_upload_session()
--   - public.validate_request_upload_object()
--   - public.release_request_upload_slot()
--   - private.consume_request_upload_session()
--
-- These functions have their permissions explicitly managed in:
--   - 20261109120000_request_upload_sessions.sql
--   - 20261109120002_upload_session_hardening.sql
--   - 20261110120000_upload_session_release_lock_and_trusted_ip.sql
