-- Account Deletion Rebuild — Deletion Status Table
--
-- This migration creates a durable deletion-status tracking table that survives
-- Auth user deletion. The table is in the private schema and accessible only
-- to service_role.
--
-- IMPORTANT: The user_id foreign key uses ON DELETE SET NULL (not CASCADE) so
-- the status record survives when the Auth user is deleted. This enables safe
-- retry logic and completion tracking.

-- ---------------------------------------------------------------------------
-- 1. Deletion status table (service_role only)
-- ---------------------------------------------------------------------------

create table if not exists private.deletion_status (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,  -- Nullable to survive Auth deletion
  status text not null default 'pending'
    check (status in ('pending', 'database_completed', 'auth_deletion_pending', 'completed', 'failed')),
  requested_at timestamptz not null default now(),
  database_completed_at timestamptz,
  auth_deleted_at timestamptz,
  error_message text
);

-- Partial unique index: at most one active deletion per user (prevents concurrent requests)
-- Note: 'failed' is EXCLUDED so a new request can be made after a failed attempt
create unique index if not exists deletion_status_one_active_per_user
  on private.deletion_status (user_id)
  where status in ('pending', 'database_completed', 'auth_deletion_pending');

-- Index for finding pending/failed deletions
create index if not exists deletion_status_pending_idx
  on private.deletion_status (status)
  where status in ('pending', 'database_completed', 'auth_deletion_pending', 'failed');

-- Index for cleanup queries
create index if not exists deletion_status_requested_at_idx
  on private.deletion_status (requested_at)
  where status not in ('completed');

alter table private.deletion_status enable row level security;

-- Revoke all access from public roles
revoke all on table private.deletion_status from public, anon, authenticated;
grant all on table private.deletion_status to service_role;
-- Note: gen_random_uuid() does not create a sequence; no sequence grant needed

-- ---------------------------------------------------------------------------
-- 2. Helper function: Create deletion request
-- ---------------------------------------------------------------------------

create or replace function private.create_deletion_request(_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
declare
  _status_id uuid;
begin
  -- Verify caller is service_role
  if auth.role() <> 'service_role' then
    raise exception 'service_role required';
  end if;

  -- Check if user is staff/admin (app_role enum: 'admin', 'staff', 'customer')
  if exists (
    select 1 from public.user_roles
    where user_id = _user_id and role in ('admin', 'staff')
  ) then
    raise exception 'Staff accounts cannot be deleted via customer workflow';
  end if;

  -- Check for existing pending deletion
  if exists (
    select 1 from private.deletion_status
    where user_id = _user_id and status in ('pending', 'database_completed', 'auth_deletion_pending')
  ) then
    raise exception 'Deletion request already exists for this user';
  end if;

  -- Create deletion status record
  insert into private.deletion_status (user_id, status)
  values (_user_id, 'pending')
  returning id into _status_id;

  return _status_id;
end;
$$;

revoke all on function private.create_deletion_request(uuid) from public, anon, authenticated;
grant execute on function private.create_deletion_request(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 3. Helper function: Check if user has pending deletion
-- ---------------------------------------------------------------------------

create or replace function private.has_pending_deletion(_user_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = pg_catalog, private, pg_temp
as $$
begin
  return exists (
    select 1 from private.deletion_status
    where user_id = _user_id and status in ('pending', 'database_completed', 'auth_deletion_pending', 'failed')
  );
end;
$$;

revoke all on function private.has_pending_deletion(uuid) from public, anon, authenticated;
grant execute on function private.has_pending_deletion(uuid) to service_role;

-- Public wrapper for RLS checks (uses auth.uid() for the calling user)
create or replace function public.has_pending_deletion()
returns boolean
language plpgsql
stable
security definer
set search_path = pg_catalog, private, pg_temp
as $$
begin
  return private.has_pending_deletion(auth.uid());
end;
$$;

revoke all on function public.has_pending_deletion() from public, anon, authenticated;
grant execute on function public.has_pending_deletion() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Helper function: Mark database phase complete
-- ---------------------------------------------------------------------------

create or replace function private.complete_database_phase(_user_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
begin
  -- Verify caller is service_role
  if auth.role() <> 'service_role' then
    raise exception 'service_role required';
  end if;

  update private.deletion_status
  set status = 'database_completed',
      database_completed_at = now()
  where user_id = _user_id and status = 'pending';

  if not found then
    raise exception 'No pending deletion request found for user';
  end if;
end;
$$;

revoke all on function private.complete_database_phase(uuid) from public, anon, authenticated;
grant execute on function private.complete_database_phase(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 5. Helper function: Mark auth deletion pending
-- ---------------------------------------------------------------------------

create or replace function private.mark_auth_deletion_pending(_user_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
begin
  -- Verify caller is service_role
  if auth.role() <> 'service_role' then
    raise exception 'service_role required';
  end if;

  update private.deletion_status
  set status = 'auth_deletion_pending'
  where user_id = _user_id and status = 'database_completed';

  if not found then
    raise exception 'Database phase not completed for user';
  end if;
end;
$$;

revoke all on function private.mark_auth_deletion_pending(uuid) from public, anon, authenticated;
grant execute on function private.mark_auth_deletion_pending(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 6. Helper function: Mark deletion complete
-- ---------------------------------------------------------------------------

create or replace function private.complete_deletion(_user_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
begin
  -- Verify caller is service_role
  if auth.role() <> 'service_role' then
    raise exception 'service_role required';
  end if;

  -- Only allow completion from auth_deletion_pending (after Auth user deletion)
  update private.deletion_status
  set status = 'completed',
      auth_deleted_at = now()
  where user_id = _user_id and status = 'auth_deletion_pending';

  if not found then
    raise exception 'No deletion request in auth_deletion_pending state for user';
  end if;
end;
$$;

revoke all on function private.complete_deletion(uuid) from public, anon, authenticated;
grant execute on function private.complete_deletion(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 7. Helper function: Mark deletion failed
-- ---------------------------------------------------------------------------

create or replace function private.fail_deletion(_user_id uuid, _error_message text)
returns void
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
begin
  -- Verify caller is service_role
  if auth.role() <> 'service_role' then
    raise exception 'service_role required';
  end if;

  update private.deletion_status
  set status = 'failed',
      error_message = _error_message
  where user_id = _user_id and status in ('pending', 'database_completed', 'auth_deletion_pending');

  if not found then
    raise exception 'No active deletion request found for user';
  end if;
end;
$$;

revoke all on function private.fail_deletion(uuid, text) from public, anon, authenticated;
grant execute on function private.fail_deletion(uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- 8. Atomic preservation function - main deletion logic
-- ---------------------------------------------------------------------------

create or replace function private.preserve_account_data(_user_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, private, public, pg_temp
as $$
declare
  _is_staff boolean;
  _has_pending boolean;
begin
  -- Verify caller is service_role
  if auth.role() <> 'service_role' then
    raise exception 'service_role required';
  end if;

  -- Verify deletion request exists and is pending
  select private.has_pending_deletion(_user_id) into _has_pending;
  if not _has_pending then
    raise exception 'No pending deletion request for user';
  end if;

  -- Double-check staff status (defense in depth) - app_role enum: 'admin', 'staff', 'customer'
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role in ('admin', 'staff')
  ) into _is_staff;

  if _is_staff then
    raise exception 'Staff accounts cannot be deleted via customer workflow';
  end if;

  -- ============================================================
  -- PRESERVE: Do NOT delete these tables
  -- ============================================================
  -- - orders (financial records)
  -- - order_items (linked to orders)
  -- - repair_requests (SET NULL on user_id, preserve)
  -- - trade_in_requests (SET NULL on user_id, preserve)
  -- - sell_requests (SET NULL on user_id, preserve)
  -- - policy_acceptances (compliance evidence, will SET NULL user_id)
  -- - affiliates (financial history, will SET NULL user_id)
  -- - affiliate_commissions (linked to affiliates)
  -- - referrals (will SET NULL referrer_id)
  -- - contact_messages (never delete by email)
  -- - reviews (user content, decision needed per policy)

  -- ============================================================
  -- DELETE: Eligible personal data only
  -- ============================================================

  -- Delete wishlist items (disposable personal data)
  delete from public.wishlist_items where user_id = _user_id;

  -- Delete addresses (disposable personal data)
  delete from public.addresses where user_id = _user_id;

  -- Delete user roles (will be recreated if staff, but we already blocked staff)
  delete from public.user_roles where user_id = _user_id;

  -- Delete profile (personal identity data; FK cascade from Auth anyway)
  delete from public.profiles where id = _user_id;

  -- ============================================================
  -- DETACH: Set user_id to NULL for retained records
  -- ============================================================
  -- Note: These FKs should be ON DELETE SET NULL (see companion migration)

  -- Detach from repair requests (preserve request data)
  update public.repair_requests set user_id = null where user_id = _user_id;

  -- Detach from trade-in requests (preserve request data)
  update public.trade_in_requests set user_id = null where user_id = _user_id;

  -- Detach from sell requests (preserve request data)
  update public.sell_requests set user_id = null where user_id = _user_id;

  -- Detach from policy acceptances (preserve compliance evidence)
  update public.policy_acceptances set user_id = null where user_id = _user_id;

  -- Detach from affiliates (preserve financial history)
  update public.affiliates set user_id = null where user_id = _user_id;

  -- Detach from referrals (preserve referral history)
  update public.referrals set referrer_id = null where referrer_id = _user_id;

  -- ============================================================
  -- MARK DATABASE PHASE COMPLETE (using helper)
  -- ============================================================

  perform private.complete_database_phase(_user_id);
end;
$$;

revoke all on function private.preserve_account_data(uuid) from public, anon, authenticated;
grant execute on function private.preserve_account_data(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 9. Public wrapper for preservation function (PostgREST RPC)
--    Accepts explicit _user_id parameter for service_role callers
-- ---------------------------------------------------------------------------

create or replace function public.preserve_account_data_for_deletion(_user_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, private, public, pg_temp
as $$
begin
  -- This wrapper is for service_role only via PostgREST
  if auth.role() <> 'service_role' then
    raise exception 'service_role required';
  end if;

  -- Call internal function with explicit user_id
  perform private.preserve_account_data(_user_id);
end;
$$;

revoke all on function public.preserve_account_data_for_deletion(uuid) from public, anon, authenticated, service_role;
grant execute on function public.preserve_account_data_for_deletion(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 10. Public wrapper: Create deletion request (PostgREST RPC)
-- ---------------------------------------------------------------------------

create or replace function public.create_deletion_request(_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
begin
  if auth.role() <> 'service_role' then
    raise exception 'service_role required';
  end if;
  return private.create_deletion_request(_user_id);
end;
$$;

revoke all on function public.create_deletion_request(uuid) from public, anon, authenticated, service_role;
grant execute on function public.create_deletion_request(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 11. Public wrapper: Mark auth deletion pending (PostgREST RPC)
-- ---------------------------------------------------------------------------

create or replace function public.mark_auth_deletion_pending(_user_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
begin
  if auth.role() <> 'service_role' then
    raise exception 'service_role required';
  end if;
  perform private.mark_auth_deletion_pending(_user_id);
end;
$$;

revoke all on function public.mark_auth_deletion_pending(uuid) from public, anon, authenticated, service_role;
grant execute on function public.mark_auth_deletion_pending(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 12. Public wrapper: Mark deletion complete (PostgREST RPC)
-- ---------------------------------------------------------------------------

create or replace function public.complete_deletion(_user_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
begin
  if auth.role() <> 'service_role' then
    raise exception 'service_role required';
  end if;
  perform private.complete_deletion(_user_id);
end;
$$;

revoke all on function public.complete_deletion(uuid) from public, anon, authenticated, service_role;
grant execute on function public.complete_deletion(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 13. Public wrapper: Mark deletion failed (PostgREST RPC)
-- ---------------------------------------------------------------------------

create or replace function public.fail_deletion(_user_id uuid, _error_message text)
returns void
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
begin
  if auth.role() <> 'service_role' then
    raise exception 'service_role required';
  end if;
  perform private.fail_deletion(_user_id, _error_message);
end;
$$;

revoke all on function public.fail_deletion(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.fail_deletion(uuid, text) to service_role;

-- Notify PostgREST to refresh function cache
NOTIFY pgrst, 'reload schema';