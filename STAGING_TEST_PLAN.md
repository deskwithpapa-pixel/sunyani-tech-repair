# iAURA Mobile — Staging Test Plan

**Project:** iAURA Mobile (Supabase: `xtgodgzihengopuqikmm`)  
**Date:** 2026-11-20  
**Migrations Under Test:**
1. `20261119120000_account_deletion_rebuild.sql`
2. `20261119120001_account_deletion_fk_corrections.sql`
3. `20261119120002_account_deletion_rls_protection.sql`

**Prerequisite Migrations (must exist in staging before applying migrations 1-3 — full chronological chain):**

The following 27 migrations must be applied in exact chronological order on a fresh Supabase project before the three account-deletion migrations (1, 2, 3). Each migration builds on objects created by its predecessors.

| # | Migration File | Date | Purpose / Objects Created (referenced by account-deletion migrations) |
|---|----------------|------|-----------------------------------------------------------------------|
| 1 | `20260910091336_c65c42b2-716f-41de-ab42-66242927cc4a.sql` | 2026-09-10 | **Initial schema**: enums (`app_role`, `product_status`, `order_status`, `payment_status`, `request_status`), `update_updated_at_column()` trigger fn, core tables: `profiles`, `user_roles`, `categories`, `products`, `addresses`, `orders`, `order_items`, `wishlist_items`, `reviews`, `repair_requests`, `trade_in_requests`, `sell_requests`, `contact_messages`, `referrals`, `affiliates`, `affiliate_clicks`, `affiliate_commissions`; `has_role()` function; RLS policies; `handle_new_user()` trigger on `auth.users` |
| 2 | `20260910091428_1684e4d3-f6ba-4782-ad32-c0245fd9e6c6.sql` | 2026-09-10 | Privilege revokes/grants for initial schema tables |
| 3 | `20261001221947_268ab08c-5caa-40e9-9e9b-834b7d09cc17.sql` | 2026-10-01 | `place_order` RPC v1 (later revoked) |
| 4 | `20261005012417_c4da5371-629f-4d7a-9aae-eab49d9058a2.sql` | 2026-10-05 | `super_admin` role (referenced in early staff check), `has_role()`, `has_permission()`, `my_admin_role()` functions, admin/staff RLS policies |
| 5 | `20261005012445_8d902285-7697-4e93-b2c7-3027ed1b1a69.sql` | 2026-10-05 | Privilege revokes/grants for admin functions |
| 6 | `20261020120000_product_images_storage.sql` | 2026-10-20 | `product-images` storage bucket + policies |
| 7 | `20261025120000_preorder_originals_flags.sql` | 2026-10-25 | `products.is_preorder`, `products.is_original`, new categories |
| 8 | `20261025130000_request_photos_and_sale_price.sql` | 2026-10-25 | `products.compare_at_price`, request `image_urls` columns, **`request-attachments` storage bucket** (required for upload sessions) |
| 9 | `20261026120000_order_payment_reporting.sql` | 2026-10-26 | `orders.payment_reported_at`, `orders.client_reference`, `place_order_v2` RPC, `report_order_payment` RPC (called by Migration 3) |
| 10 | `20261028120000_submit_request_rpcs.sql` | 2026-10-28 | First versions of `submit_repair_request`, `submit_trade_in_request`, `submit_sell_request` RPCs (later replaced) |
| 11 | `20261101120000_policy_acceptance.sql` | 2026-11-01 | `policy_versions` table, `policy_acceptances` table (FK to `auth.users` CASCADE → changed to SET NULL by Migration 2), `record_checkout_policy_acceptance`, `record_registration_policy_acceptance`, `record_new_user_policy_acceptance` trigger, **`place_order_v3` RPC** (called by Migration 3), revokes legacy `place_order`/`place_order_v2` |
| 12 | `20261104120000_revoke_legacy_request_rpcs.sql` | 2026-11-04 | Revokes legacy RPC overloads |
| 13 | `20261105120000_chat_rate_limits.sql` | 2026-11-05 | `private.chat_rate_limits`, `consume_chat_quota` |
| 14 | `20261107120000_request_attachments_private.sql` | 2026-11-07 | Sets `request-attachments` bucket to private |
| 15 | `20261108120000_security_privilege_hardening.sql` | 2026-11-08 | **Global default privilege revokes** for `postgres` role; default privileges for `public` and **`private` schemas** (grants to `service_role`). **✅ Dependency resolved:** Migration 13 (`20261105120000_chat_rate_limits.sql`) creates the `private` schema (line 1). Migration 15 references the existing schema. Migration 16 also uses `CREATE SCHEMA IF NOT EXISTS private` (idempotent). No workaround required. |
| 16 | `20261109120000_request_upload_sessions.sql` | 2026-11-09 | **Creates `private` schema**, `private.request_upload_sessions` table (FK to `auth.users` CASCADE — kept CASCADE by Migration 2), `create_request_upload_session()` (zero-arg, later dropped), `validate_request_upload_object()`, `private.consume_request_upload_session()`, `submit_repair_request`, `submit_trade_in_request`, `submit_sell_request` (new versions with `image_urls`), storage policies for `request-attachments` |
| 17 | `20261109120001_remediate_upload_sessions.sql` | 2026-11-09 | `private.upload_rate_limits`, updated `validate_request_upload_object` with 5-file limit |
| 18 | `20261109120002_upload_session_hardening.sql` | 2026-11-09 | `private.upload_session_attempts`, trusted IP rate limiting, staff storage SELECT policies |
| 19 | `20261110120000_upload_session_release_lock_and_trusted_ip.sql` | 2026-11-10 | **`release_request_upload_slot()`** (serializes with row lock), **new `create_request_upload_session(inet, uuid)` signature (service_role only)** — old zero-arg version dropped. Migration 3 references this exact signature. |
| 20 | `20261111120000_upload_session_deletion_secret.sql` | 2026-11-11 | `private.request_upload_deletion_claims`, begin/finalize/cleanup deletion functions |
| 21 | `20261111120001_upload_deletion_claims.sql` | 2026-11-11 | Revised deletion claims table |
| 22 | `20261111120002_upload_deletion_wrappers.sql` | 2026-11-11 | Public wrappers for begin/finalize deletion |
| 23 | `20261111120003_has_active_deletion_claim_wrapper.sql` | 2026-11-11 | Public wrapper for `has_active_deletion_claim` |
| 24 | `20261111120004_finalize_deletion_row_count.sql` | 2026-11-11 | Fix boolean→integer row count in finalize |
| 25 | `20261111120005_transactional_upload_quota.sql` | 2026-11-11 | BEFORE INSERT trigger on `storage.objects` for quota enforcement |
| 26 | `20261113120000_reconcile_upload_deletion_claims_wrapper.sql` | 2026-11-13 | Public wrapper for reconciliation |
| 27 | `20261113130000_reconcile_upload_deletion_counter.sql` | 2026-11-13 | Trigger `sync_upload_count_after_deletion` |

**Account-Deletion Migrations Under Test (applied after all 27 prerequisites):**
1. `20261119120000_account_deletion_rebuild.sql` — `private.deletion_status`, `private.create_deletion_request`, `private.has_pending_deletion`, `public.has_pending_deletion()`, `private.complete_database_phase`, `private.mark_auth_deletion_pending`, `private.complete_deletion`, `private.fail_deletion`, `private.preserve_account_data`, public wrapper RPCs
2. `20261119120001_account_deletion_fk_corrections.sql` — FK changes: `orders.user_id`, `policy_acceptances.user_id`, `affiliates.user_id`, `referrals.referrer_id`, `reviews.user_id` → SET NULL; others keep CASCADE
3. `20261119120002_account_deletion_rls_protection.sql` — RLS policies with `not public.has_pending_deletion()` checks, RPC replacements with deletion checks (6 RPCs)

**Environment:** Dedicated staging Supabase project (non-production)  
**Scope:** End-to-end verification of account deletion rebuild, RLS protections, RPC replacements, and checkout stock validation.

---

## Safety Restrictions (Enforced)
- No migrations applied to production database
- No production data accessed or modified
- No application code or SQL migrations modified during test execution
- No commits, pushes, or deployments
- All tests run against isolated staging environment only

---

## Test 1 — Migration Application Order & Schema Verification

**Objective:** Apply prerequisite migrations + migrations 1, 2, 3 in order to staging project and verify schema.

**Steps:**
1. Create fresh staging Supabase project
2. Apply all prerequisite migrations listed above (in chronological order)
3. Apply Migration 1: `20261119120000_account_deletion_rebuild.sql`
4. Apply Migration 2: `20261119120001_account_deletion_fk_corrections.sql`
5. Apply Migration 3: `20261119120002_account_deletion_rls_protection.sql`
6. Run `supabase db diff` or inspect `pg_catalog` to verify all objects created

**Expected Result:**
- All migrations (prerequisites + 1, 2, 3) apply without errors
- `private.deletion_status` table exists with correct columns and constraints (user_id nullable, status enum, timestamps)
- `public.has_pending_deletion()` function exists, `security definer`, granted to `anon, authenticated`
- All 6 RPC functions exist with correct signatures and grants:
  - `public.create_deletion_request(uuid)` → `service_role`
  - `public.preserve_account_data_for_deletion(uuid)` → `service_role`
  - `public.mark_auth_deletion_pending(uuid)` → `service_role`
  - `public.complete_deletion(uuid)` → `service_role`
  - `public.fail_deletion(uuid, text)` → `service_role`
  - `public.has_pending_deletion()` → `anon, authenticated`
- RLS policies on all target tables include `not public.has_pending_deletion()` check (see Test 8 for full list)
- `wishlist_items` policies: `own wishlist select`, `own wishlist insert`, `own wishlist delete` (no UPDATE — no user-updatable columns exist)
- `reviews.user_id` FK is `ON DELETE SET NULL` and column is nullable (approved SET NULL retention policy)
- `orders.user_id`, `policy_acceptances.user_id`, `affiliates.user_id`, `referrals.referrer_id` FKs are `ON DELETE SET NULL`
- `user_roles`, `addresses`, `wishlist_items`, `private.request_upload_sessions`, `affiliate_commissions`, `affiliate_clicks` FKs remain `ON DELETE CASCADE`
- `repair_requests.user_id`, `trade_in_requests.user_id`, `sell_requests.user_id`, `referrals.referred_user_id` remain `ON DELETE SET NULL` (already SET NULL in source)

**Evidence:**
- Migration execution logs (no errors)
- `\d+ private.deletion_status` output
- `\df+ public.has_pending_deletion` and all 5 public wrapper RPC functions
- `\d+ public.reviews` showing `user_id` nullable, FK `ON DELETE SET NULL`
- `SELECT * FROM pg_policies WHERE tablename IN ('wishlist_items','orders','reviews','addresses','profiles','repair_requests','trade_in_requests','sell_requests','affiliates','contact_messages')` showing deletion check
- `SELECT conname, confupdtype, confdeltype FROM pg_constraint WHERE confrelid = 'auth.users'::regclass;` to verify all FK behaviors

---

## Test 2 — Migration History & Schema Consistency

**Objective:** Verify migration history table and generated types are correct.

**Steps:**
1. Check `supabase_migrations.schema_migrations` table
2. Verify PostgREST schema cache reloaded (`NOTIFY pgrst, 'reload schema'`)
3. Generate TypeScript types: `supabase gen types typescript --project-id <staging> > types.ts`
4. Compare generated types against `src/integrations/supabase/types.ts`

**Expected Result:**
- All three migration versions recorded in `schema_migrations` in correct order
- No pending schema reload needed
- Generated types include `deletion_status` table and 5 new RPC signatures
- Types match `src/integrations/supabase/types.ts` exactly

**Evidence:**
- `SELECT * FROM supabase_migrations.schema_migrations ORDER BY version;`
- Generated `types.ts` diff shows only expected additions

---

## Test 3 — Account Deletion Request & Fresh Re-authentication (Full Frontend Flow)

**Objective:** Verify complete deletion request flow matching DeleteAccountDialog.tsx + account-deletion.ts server functions.

**Steps:**
1. Create test user, sign in
2. Open DeleteAccountDialog, enter password + type "DELETE"
3. Frontend calls `supabase.auth.signInWithPassword()` to get fresh access token (password re-auth)
4. Frontend calls `requestAccountDeletion()` server function (via `useServerFn`) with fresh token:
   - Server: `verifyRecentAuth()` checks AMR claim (`pwd`/`password` method, timestamp ≤ 10 min)
   - Server: `checkStaffRoles()` blocks staff/admin
   - Server: `create_deletion_request()` RPC creates `private.deletion_status` row (`status = 'pending'`)
5. Frontend automatically calls `processAccountDeletion()` server function:
   - Server: `verifyRecentAuth()` + `checkStaffRoles()` again
   - Server: `preserve_account_data_for_deletion()` RPC runs atomic preservation (SET NULL, deletes, detaches)
   - Server: `complete_database_phase()` RPC sets `status = 'database_completed'`
   - Server: `mark_auth_deletion_pending()` RPC sets `status = 'auth_deletion_pending'`
   - Server: `supabaseAdmin.auth.admin.deleteUser()` deletes Auth user
   - Server: `complete_deletion()` RPC sets `status = 'completed'`, `auth_deleted_at = now()`
6. If Auth deletion fails (e.g., network error), frontend shows "Database records processed. Auth deletion failed — you can retry." and enables "Retry (Re-verify Password)" button
7. Retry flow: User re-enters password → fresh token → calls `retryAuthDeletion()` server function:
   - Server: Verifies status is `database_completed` or `auth_deletion_pending` with `database_completed_at` set
   - Server: Retries `deleteUser()` if Auth user still exists
   - Server: Calls `complete_deletion()` to mark `completed`

**Expected Result:**
- `private.deletion_status` row created with `status = 'pending'`, `requested_at` set
- `public.has_pending_deletion()` returns `true` for this user
- AMR check enforces fresh password auth within 10-minute window (`account-deletion.ts` line 63)
- Staff accounts blocked at request phase (`checkStaffRoles`)
- Full flow completes through all states: `pending` → `database_completed` → `auth_deletion_pending` → `completed`
- On Auth deletion failure: status = `failed` with `error_message` containing "Auth deletion failed", retry available

**Evidence:**
- `SELECT * FROM private.deletion_status WHERE user_id = '<test-user>';` shows progression through states
- Frontend DeleteAccountDialog shows correct stage messages ("Preserving business records...", "Database records processed...")
- `public.has_pending_deletion()` returns `true` during pending/database_completed/auth_deletion_pending
- Staff account test: attempt deletion with staff role → blocked with "Staff accounts cannot be deleted"

---

## Test 4 — Retry Behavior After Controlled Failure Injection

**Objective:** Verify failed deletion can be retried using actual failure paths (not manual status manipulation). The failure must exercise the real `preserve_account_data` → `fail_deletion` code path.

**Failure-Injection Method (based on actual Migration 1 logic):**

The `private.preserve_account_data(_user_id uuid)` function (lines 257–348) performs these operations in sequence:
1. Verifies caller is `service_role`
2. Checks `private.has_pending_deletion(_user_id)` — raises if no pending request
3. Double-checks staff status via `user_roles` — raises if admin/staff
4. **DELETE** from `wishlist_items`, `addresses`, `user_roles`, `profiles` where `user_id = _user_id`
5. **UPDATE** `repair_requests`, `trade_in_requests`, `sell_requests`, `policy_acceptances`, `affiliates`, `referrals` SET `user_id = NULL` / `referrer_id = NULL` where `user_id = _user_id`
6. Calls `private.complete_database_phase(_user_id)` — raises if status not `pending`

If any step raises an exception, the `account-deletion.ts` server function (line 140–144) catches it and calls `public.fail_deletion(_user_id, _error_message)`, which updates the status to `failed` with the error message.

**Valid failure-injection techniques (no migration modifications, SQL-only):**

| Technique | How to Execute | Why It Works |
|-----------|----------------|--------------|
| **Concurrent row lock** | In a separate `psql` session: `BEGIN; SELECT * FROM public.wishlist_items WHERE user_id = '<test-user>' FOR UPDATE; -- hold lock`<br>Then trigger deletion. The `DELETE FROM wishlist_items` in `preserve_account_data` will block until lock timeout (`lock_timeout` default) or deadlock, raising `lock_wait_timeout` or `deadlock_detected`. | Exercises real contention failure; `fail_deletion` records the actual PostgreSQL error. |
| **Constraint violation via bad data** | Before deletion, insert a row that will cause the UPDATE to violate a constraint. Example: `INSERT INTO public.affiliates (user_id, affiliate_code, status, commission_rate) VALUES ('<test-user>', 'DUPLICATE-CODE', 'active', 10);` (unique `affiliate_code` conflict if code exists). The `UPDATE affiliates SET user_id = NULL` won't fail, but a `CHECK` constraint or trigger could be added temporarily via `CREATE TRIGGER` (allowed during test as one-off SQL). | Causes real constraint error during preservation. |
| **Revoke `service_role` grant on a target table** | `REVOKE ALL ON TABLE public.wishlist_items FROM service_role;` (then `GRANT ALL ...` to restore). `service_role` normally bypasses RLS but respects explicit grants. The `DELETE` will raise `permission denied`. | Direct permission failure recorded by `fail_deletion`. |
| **Simulate `complete_database_phase` failure** | The function checks `status = 'pending'` before updating to `database_completed`. If status was already advanced (e.g., by a bug), it raises `No pending deletion request found for user`. Not a realistic injection but verifies the error path. | Verifies `fail_deletion` captures helper errors. |

**Recommended approach for staging:** Use **Technique 1 (concurrent row lock)** — it requires no schema changes, uses only standard SQL, exercises a realistic production failure mode (concurrent modification), and the error message will be a genuine PostgreSQL error recorded in `error_message`.

**Steps:**
1. Request account deletion via frontend (DeleteAccountDialog) — status = `pending`
2. In a separate database session, open a transaction and lock a row that `preserve_account_data` will delete/update:
   ```sql
   BEGIN;
   SELECT * FROM public.wishlist_items WHERE user_id = '<test-user>' FOR UPDATE;
   -- Keep transaction open (do not commit)
   ```
3. Trigger the database phase (frontend calls `processAccountDeletion()` → server calls `preserve_account_data_for_deletion()`)
4. Observe `preserve_account_data` blocks on the row lock, eventually times out (default `lock_timeout` = 0 = wait forever; set `SET lock_timeout = '5s'` in the locking session for faster test)
5. Verify `private.deletion_status` status = `failed` with `error_message` containing `lock_wait_timeout` or `deadlock_detected`
6. Verify unique index allows new request after `failed` status (failed excluded from partial unique index)
7. **Release the lock** (commit/rollback the blocking session)
8. Retry deletion request via frontend (DeleteAccountDialog "Retry" button)
9. Verify new `pending` row created, previous `failed` row preserved for audit

**Expected Result:**
- Failure during `preserve_account_data_for_deletion` RPC invokes `fail_deletion` automatically (per `account-deletion.ts` line 140-144)
- `private.deletion_status` row shows `status = 'failed'` with descriptive `error_message` (actual PostgreSQL error text)
- Unique index on `private.deletion_status (user_id) WHERE status IN ('pending','database_completed','auth_deletion_pending')` allows retry after `failed`
- Retry creates new `pending` row; old `failed` row retained for audit
- `requestAccountDeletion()` server function succeeds on retry

**Evidence:**
- `SELECT * FROM private.deletion_status WHERE user_id = '<test-user>';` shows both rows (one `failed`, one `pending`)
- Frontend retry flow works without "already pending" error
- Error message from injected failure appears in `error_message` column (e.g., `ERROR:  lock wait timeout` or `ERROR:  deadlock detected`)

---

## Test 5 — Review Retention & User_id Detachment

**Objective:** Verify reviews survive account deletion with `user_id` set to NULL.

**Steps:**
1. Create test user, add review (via `submit_review` RPC or direct insert)
2. Verify `reviews.user_id` = test user, `user_id` NOT NULL
3. Complete full account deletion (database phase + auth phase)
4. Verify `reviews.user_id` is now NULL for that review
5. Verify review content (`rating`, `comment`, `product_id`) preserved
6. Verify review still visible in public product reviews list

**Expected Result:**
- After auth user deletion, `reviews.user_id` becomes NULL (FK `ON DELETE SET NULL`)
- Review row not deleted
- Review content unchanged
- Review still queryable via public SELECT (no user_id filter breaks it)

**Evidence:**
- `SELECT id, user_id, product_id, rating, comment FROM public.reviews WHERE product_id = '<test-product>';` before and after deletion
- Before: `user_id` = test user UUID
- After: `user_id` = NULL, all other columns identical

---

## Test 6 — Preservation of Orders, Payment Evidence & Required Records

**Objective:** Verify orders and related records are preserved with user_id detached.

**Steps:**
1. Create test user, place order via `place_order_v3` (cash payment)
2. Verify `orders.user_id` = test user, `payment_status` = 'pending' or 'paid'
3. Report payment via `report_order_payment` (momo payment)
4. Complete full account deletion
5. Verify `orders.user_id` is NULL, order row preserved
6. Verify `order_items` preserved (FK to orders, not users)
7. Verify `policy_acceptances` preserved with `user_id` NULL
8. Verify `affiliates` record preserved with `user_id` NULL (if applicable)

**Expected Result:**
- `orders.user_id` → NULL (FK SET NULL)
- `order_items` unchanged (references order, not user)
- `policy_acceptances.user_id` → NULL
- `affiliates.user_id` → NULL
- No data loss for financial/legal records

**Evidence:**
- `SELECT * FROM public.orders WHERE user_id IS NULL AND id = '<test-order>';`
- `SELECT * FROM public.order_items WHERE order_id = '<test-order>';`
- `SELECT * FROM public.policy_acceptances WHERE user_id IS NULL AND order_id = '<test-order>';`

---

## Test 7 — Preservation of Active Repair/Trade-in/Sell Requests & Photos

**Objective:** Verify request records survive deletion with user_id detached; verify upload sessions behavior (CASCADE — sessions are ephemeral and deleted with user).

**Steps:**
1. Create test user, submit repair request via `submit_repair_request`
2. Upload photos via `create_request_upload_session` + storage
3. Submit trade-in and sell requests similarly
4. Complete full account deletion
5. Verify all request rows preserved with `user_id` → NULL
6. Verify `private.request_upload_sessions` rows for this user are DELETED (FK is `ON DELETE CASCADE` per Migration 2 line 183 — sessions are ephemeral, 1-hour TTL)
7. Verify uploaded photos in storage still accessible (storage objects are independent of upload sessions)

**Expected Result:**
- `repair_requests.user_id`, `trade_in_requests.user_id`, `sell_requests.user_id` → NULL (already SET NULL in source migration `20260910091336_initial_schema.sql`)
- Request content (device info, images, tracking codes) preserved
- Storage objects not deleted by account deletion
- `private.request_upload_sessions` rows for deleted user removed by CASCADE (expected — sessions are short-lived, 1-hour expiry)
- No orphan cleanup issues (sessions auto-expire via `expires_at` index + cleanup jobs)

**Evidence:**
- `SELECT * FROM public.repair_requests WHERE user_id IS NULL AND tracking_code = '<test-code>';`
- `SELECT * FROM private.request_upload_sessions WHERE user_id = '<deleted-user>';` returns 0 rows (CASCADE delete)
- Storage bucket objects still exist for test uploads

---

## Test 8 — RLS Restrictions During Pending Account Deletion

**Objective:** Verify all customer-facing INSERT/UPDATE/DELETE blocked while deletion pending (per Migration 3 policies).

**Steps:**
1. Request account deletion (status = 'pending')
2. Attempt each of the following as the same user:
   - INSERT profile (should fail — policy `own profile insert`)
   - UPDATE profile (should fail — policy `own profile update`)
   - INSERT address (should fail — policy `own addresses insert`)
   - UPDATE address (should fail — policy `own addresses update`)
   - DELETE address (should fail — policy `own addresses delete`)
   - INSERT wishlist item (should fail — policy `own wishlist insert`)
   - DELETE wishlist item (should fail — policy `own wishlist delete`)
   - INSERT order via `place_order_v3` RPC (should fail — RPC has deletion check at line 547)
   - INSERT repair request via `submit_repair_request` RPC (should fail — RPC has deletion check at line 320)
   - INSERT trade-in request via `submit_trade_in_request` RPC (should fail — RPC has deletion check at line 379)
   - INSERT sell request via `submit_sell_request` RPC (should fail — RPC has deletion check at line 438)
   - INSERT affiliate application (should fail — policy `own affiliate apply`)
   - INSERT contact message (should fail — policy `anyone can send a message`)
   - INSERT review (should fail — policy `own reviews write`)
   - UPDATE review (should fail — policy `own reviews update`)
   - Payment reporting via `report_order_payment` RPC (should fail — RPC has deletion check at line 659)
   - Upload session creation via `create_request_upload_session` (should fail — RPC checks `_user_id` param at line 496)

**Expected Result:**
- All operations above raise exception containing "Cannot" + "while account deletion is pending"
- SELECT operations still work (user can view their data) — SELECT policies do NOT have deletion check (except where explicitly noted)
- `public.has_pending_deletion()` returns `true` during pending state
- Anon operations (repair, trade-in, sell, contact message) still work for anon users (deletion check only applies when `auth.role() = 'authenticated'`)

**Evidence:**
- Error messages from each failed operation
- `SELECT public.has_pending_deletion();` returns `true`
- Verify anon requests succeed: call `submit_repair_request` without JWT → succeeds

---

## Test 9 — Wishlist SELECT, INSERT, DELETE Behavior

**Objective:** Verify wishlist policies allow SELECT/INSERT/DELETE (no UPDATE), enforce deletion check, and CASCADE deletes items on account deletion.

**Steps:**
1. As authenticated user (no pending deletion):
   - SELECT wishlist items → should succeed (policy `own wishlist select`)
   - INSERT wishlist item → should succeed (policy `own wishlist insert`)
   - DELETE wishlist item → should succeed (policy `own wishlist delete`)
   - Attempt UPDATE wishlist item via direct SQL (e.g., `UPDATE wishlist_items SET product_id = '...' WHERE id = '...'`) → should fail with "permission denied for table wishlist_items" (no UPDATE policy exists)
2. Request account deletion (status = 'pending')
3. Repeat SELECT/INSERT/DELETE → all should fail with deletion error ("Cannot select/insert/delete while account deletion is pending")
4. Complete deletion, verify wishlist items DELETED (FK CASCADE on `wishlist_items.user_id` per Migration 2 line 182)

**Expected Result:**
- SELECT/INSERT/DELETE work when no pending deletion
- All three blocked when deletion pending (via `not public.has_pending_deletion()` in each policy)
- No UPDATE policy exists (direct SQL UPDATE fails with "permission denied for table wishlist_items")
- After deletion completion, wishlist items deleted entirely (FK CASCADE — `wishlist_items.user_id` remains CASCADE)

**Evidence:**
- Policy list: `SELECT * FROM pg_policies WHERE tablename = 'wishlist_items';` shows exactly 3 policies (`select`, `insert`, `delete`)
- Direct SQL UPDATE returns "permission denied for table wishlist_items"
- Deletion error messages for pending state
- Post-deletion: `SELECT * FROM public.wishlist_items WHERE user_id = '<deleted-user>';` returns 0 rows (not NULL — rows deleted via CASCADE)

---

## Test 10 — Duplicate-Product Checkout Stock Validation

**Objective:** Verify `place_order_v3` rejects duplicate product entries that exceed stock.

**Steps:**
1. Create product with `stock_quantity = 5`
2. As authenticated user, call `place_order_v3` with basket:
   ```json
   [
     {"product_id": "<product-uuid>", "quantity": 3},
     {"product_id": "<product-uuid>", "quantity": 3}
   ]
   ```
3. Verify order rejected with "Only 5 left of <product-name>"
4. Verify no order row created, no stock deducted
5. Test valid case: basket `[{"product_id": "<uuid>", "quantity": 2}, {"product_id": "<uuid>", "quantity": 3}]` → should succeed, stock becomes 0

**Expected Result:**
- Duplicate entries aggregated before validation
- Total requested (6) > stock (5) → rejected atomically
- Valid aggregated quantity (5) ≤ stock (5) → succeeds
- Stock deducted exactly once per unique product

**Evidence:**
- Error: `Only 5 left of <product-name>` for invalid case
- Success: order created, `SELECT stock_quantity FROM public.products WHERE id = '<product-uuid>';` returns 0
- `SELECT * FROM public.orders WHERE user_id = '<test-user>';` shows 1 order for valid case, 0 for invalid

---

## Test 11 — Two Genuinely Concurrent Checkouts for Last Stock

**Objective:** Verify row-level locking prevents oversell under concurrency.

**Steps:**
1. Create product with `stock_quantity = 3`
2. Open two database sessions (or use `pgbench` / custom script)
3. Session A: `BEGIN; SELECT * FROM public.products WHERE id = '<uuid>' FOR UPDATE; -- wait`
4. Session B: `BEGIN; SELECT * FROM public.products WHERE id = '<uuid>' FOR UPDATE; -- blocks`
5. Session A: call `place_order_v3` with quantity 3 → commits
6. Session B: call `place_order_v3` with quantity 3 → should fail after lock released

**Expected Result:**
- Session A acquires `FOR UPDATE` lock, validates 3 ≥ 3, deducts → stock 0, commits
- Session B waits for lock, reads committed stock 0, validates `0 < 3` → rejects
- No oversell; final stock = 0

**Evidence:**
- Session A: order created successfully
- Session B: error `Only 0 left of <product-name>`
- `SELECT stock_quantity FROM public.products WHERE id = '<uuid>';` returns 0

---

## Test 12 — Rollback Behavior When Order Cannot Complete

**Objective:** Verify full transaction rollback on any failure during checkout.

**Steps:**
1. Create product with `stock_quantity = 2`
2. Call `place_order_v3` with basket requesting quantity 3 (exceeds stock)
3. Verify exception raised, no partial state
4. Call `place_order_v3` with valid basket but simulate policy acceptance failure (no current policy version)
5. Verify exception raised, no order created
6. Verify stock unchanged in all failure cases

**Expected Result:**
- All failures raise exception before any data modification
- `stock_quantity` unchanged
- No `orders` row inserted
- No `order_items` rows inserted
- `payment_status` not affected

**Evidence:**
- `SELECT stock_quantity FROM public.products WHERE id = '<uuid>';` unchanged after failures
- `SELECT COUNT(*) FROM public.orders WHERE user_id = '<test-user>';` = 0

---

## Test 13 — Anonymous and Authenticated Access Behavior

**Objective:** Verify anon and authenticated roles work correctly for public INSERT endpoints.

**Steps:**
1. As anon (no JWT):
   - Call `submit_repair_request` → should succeed
   - Call `submit_trade_in_request` → should succeed
   - Call `submit_sell_request` → should succeed
   - Call `create_request_upload_session` → should fail (service_role only)
   - Call `place_order_v3` → should fail (authenticated only)
   - Call `report_order_payment` → should fail (authenticated only)
2. As authenticated user (no pending deletion):
   - All above RPCs work per their grants
3. As authenticated user with pending deletion:
   - All customer RPCs fail with deletion error

**Expected Result:**
- `submit_repair_request`, `submit_trade_in_request`, `submit_sell_request`: granted to `anon, authenticated`
- `create_request_upload_session`: granted to `service_role` only
- `place_order_v3`, `report_order_payment`: granted to `authenticated` only
- Deletion check blocks all for pending-deletion users

**Evidence:**
- RPC grant inspection: `\df+ public.submit_repair_request` etc.
- Error messages for unauthorized role attempts
- Deletion errors for pending-deletion users

---

## Test 14 — Account Deletion Completion & Subsequent Authentication (Full State Machine)

**Objective:** Verify full deletion flow matching the actual state machine in account-deletion.ts and Migration 1.

**Steps:**
1. Request account deletion via frontend (DeleteAccountDialog) — status = `pending`
2. Frontend calls `processAccountDeletion()` which executes entire flow server-side:
   - `preserve_account_data_for_deletion()` RPC runs atomic preservation
   - `complete_database_phase()` RPC sets `status = 'database_completed'`, `database_completed_at = now()`
   - `mark_auth_deletion_pending()` RPC sets `status = 'auth_deletion_pending'`
   - `supabaseAdmin.auth.admin.deleteUser()` deletes Auth user (service_role Admin API)
   - `complete_deletion()` RPC sets `status = 'completed'`, `auth_deleted_at = now()`
3. Verify all SET NULL FKs have `user_id` = NULL (orders, policy_acceptances, affiliates, referrals.referrer_id, reviews)
4. Verify all CASCADE FKs have rows deleted (user_roles, addresses, wishlist_items, private.request_upload_sessions, affiliate_commissions, affiliate_clicks)
5. Verify user no longer exists in `auth.users`
6. Attempt to sign in with deleted credentials → should fail
7. Verify `public.has_pending_deletion()` returns `false` for deleted user (row status = `completed`)

**Expected Result:**
- State machine progression: `pending` → `database_completed` → `auth_deletion_pending` → `completed`
- Database phase (preserve_account_data) detaches SET NULL records, deletes CASCADE records
- Auth phase removes user from `auth.users` via Admin API
- If Auth user already gone (user_not_found), flow proceeds to `complete_deletion()` directly
- Post-deletion: no authentication possible
- `private.deletion_status` row remains with `status = 'completed'`, `auth_deleted_at` set for audit
- `public.has_pending_deletion()` returns `false` (status `completed` not in pending check)

**Evidence:**
- `SELECT * FROM private.deletion_status WHERE user_id = '<deleted-user>';` shows `status = 'completed'`, `database_completed_at` and `auth_deleted_at` populated
- `SELECT * FROM auth.users WHERE id = '<deleted-user>';` returns 0 rows
- Sign-in attempt fails with "Invalid credentials" or similar
- SET NULL tables: `SELECT * FROM public.orders WHERE user_id IS NULL AND id = '<test-order>';` etc.
- CASCADE tables: `SELECT * FROM public.addresses WHERE user_id = '<deleted-user>';` returns 0 rows
- `SELECT public.has_pending_deletion();` returns `false` for deleted user context

---

## Test Execution Notes

- **Order:** Tests 1–2 (setup), 3–4 (deletion flow), 5–7 (data retention), 8–12 (RLS & checkout), 13 (auth/roles), 14 (completion)
- **Isolation:** Each test should use fresh test users or clean up between tests
- **Automation:** Tests 10–11 benefit from scripted concurrency; others can be manual or scripted
- **Rollback:** Staging database should be snapshotted before test run for quick reset

---

## Staging Restoration After Failure Injection (Test 4) / Between Tests

After Test 4 (or any test that modifies deletion status or auth users), restore staging to a clean state for subsequent tests:

### Option A: Full Staging Reset (Recommended)
1. **Snapshot/restore**: If Supabase project supports snapshots, restore to pre-test snapshot.
2. **Re-apply all migrations**: Drop and recreate the staging project, apply all 30 migrations (27 prerequisites + 3 under test) in chronological order.
   - All 27 prerequisite migrations apply cleanly on a fresh project. Migration 13 creates the `private` schema; Migration 15 and 16 reference it correctly. No workaround needed.

### Option B: Targeted Cleanup (Faster, for Test 4 retry verification)
After Test 4 failure injection and retry verification, clean up only the test artifacts:

```sql
-- 1. Remove all deletion status rows for test user(s)
DELETE FROM private.deletion_status WHERE user_id = '<test-user-uuid>';

-- 2. Delete the test auth user (if auth deletion succeeded or needs cleanup)
-- Requires service_role / dashboard: supabaseAdmin.auth.admin.deleteUser('<test-user-uuid>')
-- Or via SQL (if using supabase_auth_admin extension):
-- SELECT auth.admin_delete_user('<test-user-uuid>');

-- 3. Restore any revoked grants (if Technique 3 was used)
GRANT ALL ON TABLE public.wishlist_items TO service_role;
-- Repeat for any other tables where grants were revoked

-- 4. Release any held locks (commit/rollback blocking sessions)
-- Ensure no open transactions from failure injection

-- 5. Clean up test data created during tests
DELETE FROM public.orders WHERE user_id = '<test-user-uuid>';
DELETE FROM public.repair_requests WHERE user_id = '<test-user-uuid>';
DELETE FROM public.trade_in_requests WHERE user_id = '<test-user-uuid>';
DELETE FROM public.sell_requests WHERE user_id = '<test-user-uuid>';
DELETE FROM public.addresses WHERE user_id = '<test-user-uuid>';
DELETE FROM public.wishlist_items WHERE user_id = '<test-user-uuid>';
DELETE FROM public.profiles WHERE id = '<test-user-uuid>';
DELETE FROM public.user_roles WHERE user_id = '<test-user-uuid>';
DELETE FROM public.affiliates WHERE user_id = '<test-user-uuid>';
DELETE FROM public.referrals WHERE referrer_id = '<test-user-uuid>';
DELETE FROM public.reviews WHERE user_id = '<test-user-uuid>';
DELETE FROM private.request_upload_sessions WHERE user_id = '<test-user-uuid>';
-- Note: CASCADE FKs on addresses, wishlist_items, user_roles, request_upload_sessions
-- will auto-delete when auth user is deleted, but explicit cleanup ensures isolation.
```

### Option C: Fresh Test User Per Test (Simplest Isolation)
- Create a **new unique test user** for each test (Tests 3–14).
- No cleanup needed between tests; only final cleanup after all tests.
- Auth user creation via `supabaseAdmin.auth.admin.createUser()` or frontend signup.
- Avoids all cross-test contamination and lock/state issues.

**Recommendation:** Use **Option C** for primary test runs. Use **Option A** if schema-level changes were made (e.g., grant revokes in Test 4 Technique 3). Document which option was used in test evidence.

---

## Blockers & Dependencies

| Blocker | Status | Resolution |
|---------|--------|------------|
| Dedicated staging Supabase project | Required | Create before test execution |
| Test data setup scripts | Optional | Manual setup acceptable for initial run |
| Concurrent checkout test tooling | Optional | `pgbench` or custom Node/Python script |

---

## Sign-off Criteria

All 14 tests PASS with documented evidence. No P0/P1 defects remain.

**Document Version:** 1.0  
**Created:** 2026-11-20  
**Author:** iAURA Mobile — Account Deletion Rebuild Audit