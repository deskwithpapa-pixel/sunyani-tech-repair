# Admin Backend Upgrade — Phased Plan

## Audit summary

**KEEP (works today):** sign-in/registration, shop, product pages, cart, checkout (server-priced order placement), customer dashboard, order and repair tracking, service forms, the single-page /admin with Overview, Products, Orders, Requests, Messages tabs.

**Security gaps found:**
1. Signed-in customers can create orders and order lines directly, skipping checkout, so they could set their own prices. Checkout itself doesn't need this access.
2. Only "admin" is checked anywhere. The "staff" role exists but grants nothing, and there's no Super Admin.
3. Admins can't see customer profiles, so a Customers page isn't possible yet.
4. No activity log, so nobody can see who changed what.
5. Order status can jump anywhere (for example from delivered back to pending), and cancelling an order doesn't return stock.

## Phase 2 — Security (database)
- Remove customers' direct ability to create orders and order lines. Orders can then only come in through checkout.
- Add a `super_admin` role. Add a single permission check that maps each role to its allowed areas: super admin gets everything, admin gets operations, staff gets orders, repairs and messages only. Update the access rules on every admin table to use it.
- Let admins read customer profiles. Only super admins can change who has which role.
- Add an `admin_activity` log (who, action, item, item ID, time), filled in automatically when products, stock, orders, requests, reviews or roles change.
- Order status safety: allow only valid steps. Cancelling puts stock back and records the change in the log.

## Phase 3 — Core admin (separate pages)
Replace the tabbed /admin with a sidebar layout and its own pages: `/admin` (dashboard), `/admin/orders`, `/admin/products`, `/admin/inventory`, `/admin/customers`, `/admin/categories`. The existing Products, Orders and Requests screens are reused, not rewritten.
- Dashboard: real counts with a date filter (today / 7 / 30 days): revenue from delivered and paid orders, order count, average order value, low stock, recent orders.
- Orders: search, status and payment filters, a detail view, and a confirmation before cancelling.
- Inventory: stock list with quick changes, each one logged.
- Customers: list and search, each customer's order history and total spent.
- Categories: create, edit, reorder, turn on and off.

## Phase 4 — Operations
`/admin/repairs` and `/admin/trade-ins` (trade-in plus buy & sell), `/admin/reviews` (publish or hide), `/admin/messages`. Notifications show a live badge for new orders and requests.

## Phase 5 — Insight
`/admin/reports` (sales by day, top products, orders by status, built from real data only), `/admin/activity`, and a search box in the top bar covering orders, products, customers and tracking codes.

## Deferred
Promotions, a Settings page saved to the database, photo uploads, suspending customer accounts. These need new features first, so they'll come in later rounds.

## Technical details
- Migration: drop the policies "own orders insert" and "own order items insert". Add `super_admin` to the `app_role` enum. Add `has_permission(uid, perm text)` (security definer) and swap the admin policies over to it. Add a profiles SELECT policy for admins. Make writes to `user_roles` super-admin only. Create `admin_activity` with grants, row-level security and AFTER triggers. Add a BEFORE UPDATE trigger on orders for status transitions and restocking on cancel.
- Existing admins become super_admin, so nobody gets locked out.
- Routes: `src/routes/admin.tsx` becomes a layout with `<Outlet/>` plus child files `admin.index.tsx`, `admin.orders.tsx`, and so on. `useAuth` exposes the role and its permissions, used only to hide parts of the screen. The database rules enforce access.
- Order of work: Phase 2, then 3, then 4, then 5. Each phase gets a typecheck and a signed-out browser check.
