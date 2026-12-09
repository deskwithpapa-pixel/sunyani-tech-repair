-- Account Deletion Rebuild — RLS Policy Protection (Corrected)
--
-- Adds pending-deletion checks to customer-facing INSERT/UPDATE/DELETE policies
-- to prevent new activity once deletion is requested.
--
-- Each policy uses the public.has_pending_deletion() function (SECURITY DEFINER)
-- which reads the private.deletion_status table via service_role.
--
-- This approach:
-- - Works with existing RLS architecture
-- - Does not require broad schema changes
-- - Enforces protection at the database level (cannot be bypassed by client)
-- - Uses a simple boolean check compatible with existing policy patterns
--
-- CRITICAL: We drop ORIGINAL policy names from source migrations, not assumed names.
-- Original names verified from 20260910091336_initial_schema.sql and related migrations.

-- ---------------------------------------------------------------------------
-- 1. profiles table
-- Original: "own profile insert" (INSERT), "own profile update" (UPDATE)
-- ---------------------------------------------------------------------------
do $do$
begin
  -- own profile insert (MISSING from previous version)
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and policyname = 'own profile insert') then
    execute 'drop policy "own profile insert" on public.profiles';
  end if;
  execute $$
    create policy "own profile insert" on public.profiles
    for insert to authenticated
    with check (auth.uid() = id and not public.has_pending_deletion())
  $$;

  -- own profile update
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and policyname = 'own profile update') then
    execute 'drop policy "own profile update" on public.profiles';
  end if;
  execute $$
    create policy "own profile update" on public.profiles
    for update to authenticated
    using (auth.uid() = id and not public.has_pending_deletion())
    with check (auth.uid() = id and not public.has_pending_deletion())
  $$;
end;
$do$;

-- ---------------------------------------------------------------------------
-- 2. addresses table
-- Original: "own addresses" (ALL - select, insert, update, delete)
-- Need to split into separate policies with deletion checks
-- ---------------------------------------------------------------------------
do $do$
begin
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'addresses' and policyname = 'own addresses') then
    execute 'drop policy "own addresses" on public.addresses';
  end if;

  execute $$
    create policy "own addresses select" on public.addresses
    for select to authenticated
    using (auth.uid() = user_id and not public.has_pending_deletion())
  $$;

  execute $$
    create policy "own addresses insert" on public.addresses
    for insert to authenticated
    with check (auth.uid() = user_id and not public.has_pending_deletion())
  $$;

  execute $$
    create policy "own addresses update" on public.addresses
    for update to authenticated
    using (auth.uid() = user_id and not public.has_pending_deletion())
    with check (auth.uid() = user_id and not public.has_pending_deletion())
  $$;

  execute $$
    create policy "own addresses delete" on public.addresses
    for delete to authenticated
    using (auth.uid() = user_id and not public.has_pending_deletion())
  $$;
end;
$do$;

-- ---------------------------------------------------------------------------
-- 3. wishlist_items table
-- Original: "own wishlist" (ALL - select, insert, update, delete)
-- Table schema: id, user_id, product_id, created_at with unique(user_id, product_id)
-- No user-updatable columns exist; application uses SELECT, INSERT, DELETE only.
-- UPDATE is permitted by ALL policy but has no practical use (cannot change
-- user_id/product_id without violating unique constraint; created_at is auto).
-- Replacement policies cover SELECT, INSERT, DELETE with deletion checks.
-- ---------------------------------------------------------------------------
do $do$
begin
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'wishlist_items' and policyname = 'own wishlist') then
    execute 'drop policy "own wishlist" on public.wishlist_items';
  end if;

  execute $$
    create policy "own wishlist select" on public.wishlist_items
    for select to authenticated
    using (auth.uid() = user_id and not public.has_pending_deletion())
  $$;

  execute $$
    create policy "own wishlist insert" on public.wishlist_items
    for insert to authenticated
    with check (auth.uid() = user_id and not public.has_pending_deletion())
  $$;

  execute $$
    create policy "own wishlist delete" on public.wishlist_items
    for delete to authenticated
    using (auth.uid() = user_id and not public.has_pending_deletion())
  $$;

  -- UPDATE not added: no updatable columns in wishlist_items; application does not use UPDATE.
end;
$do$;

-- ---------------------------------------------------------------------------
-- 4. orders table (order creation)
-- Original: "own orders insert" (INSERT), "own orders update" doesn't exist
-- Only INSERT needs deletion check; UPDATE is admin-only
-- ---------------------------------------------------------------------------
do $do$
begin
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'orders' and policyname = 'own orders insert') then
    execute 'drop policy "own orders insert" on public.orders';
  end if;
  execute $$
    create policy "own orders insert" on public.orders
    for insert to authenticated
    with check (auth.uid() = user_id and not public.has_pending_deletion())
  $$;
end;
$do$;

-- ---------------------------------------------------------------------------
-- 5. repair_requests table
-- Original: "anyone can submit repairs" (INSERT to anon, authenticated)
-- No customer UPDATE policy exists in original
-- ---------------------------------------------------------------------------
do $do$
begin
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'repair_requests' and policyname = 'anyone can submit repairs') then
    execute 'drop policy "anyone can submit repairs" on public.repair_requests';
  end if;
  execute $$
    create policy "anyone can submit repairs" on public.repair_requests
    for insert to anon, authenticated
    with check (
      (auth.role() = 'anon')
      or (auth.role() = 'authenticated' and not public.has_pending_deletion())
    )
  $$;
end;
$do$;

-- ---------------------------------------------------------------------------
-- 6. trade_in_requests table
-- Original: "anyone can submit trade-ins" (INSERT to anon, authenticated)
-- ---------------------------------------------------------------------------
do $do$
begin
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'trade_in_requests' and policyname = 'anyone can submit trade-ins') then
    execute 'drop policy "anyone can submit trade-ins" on public.trade_in_requests';
  end if;
  execute $$
    create policy "anyone can submit trade-ins" on public.trade_in_requests
    for insert to anon, authenticated
    with check (
      (auth.role() = 'anon')
      or (auth.role() = 'authenticated' and not public.has_pending_deletion())
    )
  $$;
end;
$do$;

-- ---------------------------------------------------------------------------
-- 7. sell_requests table
-- Original: "anyone can submit sell requests" (INSERT to anon, authenticated)
-- ---------------------------------------------------------------------------
do $do$
begin
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'sell_requests' and policyname = 'anyone can submit sell requests') then
    execute 'drop policy "anyone can submit sell requests" on public.sell_requests';
  end if;
  execute $$
    create policy "anyone can submit sell requests" on public.sell_requests
    for insert to anon, authenticated
    with check (
      (auth.role() = 'anon')
      or (auth.role() = 'authenticated' and not public.has_pending_deletion())
    )
  $$;
end;
$do$;

-- ---------------------------------------------------------------------------
-- 8. request_upload_sessions table (private schema)
-- NO original RLS policies exist on this table in any migration.
-- The table only has service_role access. The 20261109120002 migration
-- added storage policies and functions, but NO table RLS policies.
-- DO NOT CREATE policies that never existed.
-- ---------------------------------------------------------------------------
-- (Intentionally omitted - no customer-facing RLS policies to protect)

-- ---------------------------------------------------------------------------
-- 9. referrals table (referral creation)
-- Original: "own referrals read" (SELECT), "admins manage referrals" (ALL)
-- No customer INSERT policy exists in original - referrals created via RPC/admin
-- ---------------------------------------------------------------------------
-- No customer INSERT policy to protect

-- ---------------------------------------------------------------------------
-- 10. affiliates table (affiliate application)
-- Original: "own affiliate apply" (INSERT), "own affiliate read" (SELECT), "admins manage affiliates"
-- NO "own affiliate update" policy existed in original
-- ---------------------------------------------------------------------------
do $do$
begin
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'affiliates' and policyname = 'own affiliate apply') then
    execute 'drop policy "own affiliate apply" on public.affiliates';
  end if;
  execute $$
    create policy "own affiliate apply" on public.affiliates
    for insert to authenticated
    with check (auth.uid() = user_id and not public.has_pending_deletion()
      and status = 'pending' and commission_rate = 0)
  $$;

  -- DO NOT CREATE "own affiliate update" - it never existed in original schema
end;
$do$;

-- ---------------------------------------------------------------------------
-- 11. contact_messages table
-- Original: "anyone can send a message" (INSERT to anon, authenticated)
-- ---------------------------------------------------------------------------
do $do$
begin
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'contact_messages' and policyname = 'anyone can send a message') then
    execute 'drop policy "anyone can send a message" on public.contact_messages';
  end if;
  execute $$
    create policy "anyone can send a message" on public.contact_messages
    for insert to anon, authenticated
    with check (
      (auth.role() = 'anon')
      or (auth.role() = 'authenticated' and not public.has_pending_deletion())
    )
  $$;
end;
$do$;

-- ---------------------------------------------------------------------------
-- 12. reviews table
-- Original: "own reviews write" (INSERT with purchase-eligibility check), "own reviews update" (UPDATE)
-- ---------------------------------------------------------------------------
do $do$
begin
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'reviews' and policyname = 'own reviews write') then
    execute 'drop policy "own reviews write" on public.reviews';
  end if;
  execute $$
    create policy "own reviews write" on public.reviews
    for insert to authenticated
    with check (
      auth.uid() = user_id
      and not public.has_pending_deletion()
      and exists (
        select 1 from public.order_items oi join public.orders o on o.id = oi.order_id
        where oi.product_id = reviews.product_id and o.user_id = auth.uid() and o.status = 'delivered'
      )
    )
  $$;

  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'reviews' and policyname = 'own reviews update') then
    execute 'drop policy "own reviews update" on public.reviews';
  end if;
  execute $$
    create policy "own reviews update" on public.reviews
    for update to authenticated
    using (auth.uid() = user_id and not public.has_pending_deletion())
    with check (auth.uid() = user_id and not public.has_pending_deletion())
  $$;
end;
$do$;

-- ---------------------------------------------------------------------------
-- 13. RPC Functions - Restore exact original definitions + add deletion checks
-- ---------------------------------------------------------------------------

-- ============================================================
-- submit_repair_request (from 20261109120000_request_upload_sessions.sql)
-- ============================================================
drop function if exists public.submit_repair_request(text, text, text, text, text, text, text, date, text[]);
create or replace function public.submit_repair_request(
  _customer_name text,
  _phone text,
  _email text default null,
  _device_brand text default null,
  _device_model text default null,
  _issue text default null,
  _description text default null,
  _preferred_date date default null,
  _image_urls text[] default null
)
returns table(tracking_code text)
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  _uid uuid := auth.uid();
  _code text;
begin
  if public.has_pending_deletion() then
    raise exception 'Cannot submit request while account deletion is pending';
  end if;

  if coalesce(length(trim(_customer_name)), 0) = 0 or coalesce(length(trim(_phone)), 0) = 0 then
    raise exception 'Name and phone are required';
  end if;
  if coalesce(length(trim(_device_brand)), 0) = 0 or coalesce(length(trim(_device_model)), 0) = 0 or coalesce(length(trim(_issue)), 0) = 0 then
    raise exception 'Device brand, model and issue are required';
  end if;
  if coalesce(array_length(_image_urls, 1), 0) > 5 then
    raise exception 'Maximum 5 images allowed';
  end if;
  if _image_urls is not null and exists (
    select 1 from unnest(_image_urls) as u(image_path)
    where image_path is null
      or length(image_path) > 255
      or image_path !~ '^[A-Za-z0-9_-][A-Za-z0-9._/-]*$'
      or image_path ~ '(^/|/$|//|(^|/)\.\.?(/|$))'
      or position(':' in image_path) > 0
  ) then
    raise exception 'Each image reference must be a valid request attachment object path';
  end if;
  _code := 'RP-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  insert into public.repair_requests (user_id, tracking_code, customer_name, phone, email, device_brand, device_model, issue, description, preferred_date, image_urls)
  values (_uid, _code, left(trim(_customer_name), 100), left(trim(_phone), 20), left(nullif(trim(_email), ''), 255), left(trim(_device_brand), 100), left(trim(_device_model), 100), left(trim(_issue), 200), left(nullif(trim(_description), ''), 2000), _preferred_date, _image_urls);
  perform private.consume_request_upload_session(_image_urls);
  return query select _code;
end;
$$;

revoke all on function public.submit_repair_request(text, text, text, text, text, text, text, date, text[]) from public, anon, authenticated, service_role;
grant execute on function public.submit_repair_request(text, text, text, text, text, text, text, date, text[]) to anon, authenticated;

-- ============================================================
-- submit_trade_in_request (from 20261109120000_request_upload_sessions.sql)
-- ============================================================
drop function if exists public.submit_trade_in_request(text, text, text, text, text, text, text, text, text, text[]);
create or replace function public.submit_trade_in_request(
  _customer_name text,
  _phone text,
  _email text default null,
  _device_brand text default null,
  _device_model text default null,
  _storage text default null,
  _condition text default null,
  _accessories text default null,
  _faults text default null,
  _image_urls text[] default null
)
returns table(tracking_code text)
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  _uid uuid := auth.uid();
  _code text;
begin
  if public.has_pending_deletion() then
    raise exception 'Cannot submit request while account deletion is pending';
  end if;

  if coalesce(length(trim(_customer_name)), 0) = 0 or coalesce(length(trim(_phone)), 0) = 0 then
    raise exception 'Name and phone are required';
  end if;
  if coalesce(length(trim(_device_brand)), 0) = 0 or coalesce(length(trim(_device_model)), 0) = 0 or coalesce(length(trim(_condition)), 0) = 0 then
    raise exception 'Device brand, model and condition are required';
  end if;
  if coalesce(array_length(_image_urls, 1), 0) > 5 then
    raise exception 'Maximum 5 images allowed';
  end if;
  if _image_urls is not null and exists (
    select 1 from unnest(_image_urls) as u(image_path)
    where image_path is null
      or length(image_path) > 255
      or image_path !~ '^[A-Za-z0-9_-][A-Za-z0-9._/-]*$'
      or image_path ~ '(^/|/$|//|(^|/)\.\.?(/|$))'
      or position(':' in image_path) > 0
  ) then
    raise exception 'Each image reference must be a valid request attachment object path';
  end if;
  _code := 'TI-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  insert into public.trade_in_requests (user_id, tracking_code, customer_name, phone, email, device_brand, device_model, storage, condition, accessories, faults, image_urls)
  values (_uid, _code, left(trim(_customer_name), 100), left(trim(_phone), 20), left(nullif(trim(_email), ''), 255), left(trim(_device_brand), 100), left(trim(_device_model), 100), left(nullif(trim(_storage), ''), 50), left(trim(_condition), 100), left(nullif(trim(_accessories), ''), 500), left(nullif(trim(_faults), ''), 2000), _image_urls);
  perform private.consume_request_upload_session(_image_urls);
  return query select _code;
end;
$$;

revoke all on function public.submit_trade_in_request(text, text, text, text, text, text, text, text, text, text[]) from public, anon, authenticated, service_role;
grant execute on function public.submit_trade_in_request(text, text, text, text, text, text, text, text, text, text[]) to anon, authenticated;

-- ============================================================
-- submit_sell_request (from 20261109120000_request_upload_sessions.sql)
-- ============================================================
drop function if exists public.submit_sell_request(text, text, text, text, text, text, text, numeric, text, text[]);
create or replace function public.submit_sell_request(
  _customer_name text,
  _phone text,
  _email text default null,
  _device_brand text default null,
  _device_model text default null,
  _storage text default null,
  _condition text default null,
  _asking_price numeric default null,
  _faults text default null,
  _image_urls text[] default null
)
returns table(tracking_code text)
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  _uid uuid := auth.uid();
  _code text;
begin
  if public.has_pending_deletion() then
    raise exception 'Cannot submit request while account deletion is pending';
  end if;

  if coalesce(length(trim(_customer_name)), 0) = 0 or coalesce(length(trim(_phone)), 0) = 0 then
    raise exception 'Name and phone are required';
  end if;
  if coalesce(length(trim(_device_brand)), 0) = 0 or coalesce(length(trim(_device_model)), 0) = 0 or coalesce(length(trim(_condition)), 0) = 0 then
    raise exception 'Device brand, model and condition are required';
  end if;
  if _asking_price is not null and (_asking_price <= 0 or _asking_price > 1000000) then
    raise exception 'Asking price must be between 1 and 1,000,000';
  end if;
  if coalesce(array_length(_image_urls, 1), 0) > 5 then
    raise exception 'Maximum 5 images allowed';
  end if;
  if _image_urls is not null and exists (
    select 1 from unnest(_image_urls) as u(image_path)
    where image_path is null
      or length(image_path) > 255
      or image_path !~ '^[A-Za-z0-9_-][A-Za-z0-9._/-]*$'
      or image_path ~ '(^/|/$|//|(^|/)\.\.?(/|$))'
      or position(':' in image_path) > 0
  ) then
    raise exception 'Each image reference must be a valid request attachment object path';
  end if;
  _code := 'SL-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  insert into public.sell_requests (user_id, tracking_code, customer_name, phone, email, device_brand, device_model, storage, condition, asking_price, faults, image_urls)
  values (_uid, _code, left(trim(_customer_name), 100), left(trim(_phone), 20), left(nullif(trim(_email), ''), 255), left(trim(_device_brand), 100), left(trim(_device_model), 100), left(nullif(trim(_storage), ''), 50), left(trim(_condition), 100), _asking_price, left(nullif(trim(_faults), ''), 2000), _image_urls);
  perform private.consume_request_upload_session(_image_urls);
  return query select _code;
end;
$$;

revoke all on function public.submit_sell_request(text, text, text, text, text, text, text, numeric, text, text[]) from public, anon, authenticated, service_role;
grant execute on function public.submit_sell_request(text, text, text, text, text, text, text, numeric, text, text[]) to anon, authenticated;

-- ============================================================
-- create_request_upload_session (from 20261110120000_upload_session_release_lock_and_trusted_ip.sql)
-- Current live signature: (_client_ip inet, _user_id uuid)
-- Edge Function calls this with trusted IP and verified user_id.
-- Add deletion check while preserving exact signature.
-- Check the SUPPLIED _user_id for pending deletion, NOT auth.uid() (service_role context).
-- ============================================================
drop function if exists public.create_request_upload_session(inet, uuid);
create or replace function public.create_request_upload_session(
  _client_ip inet,
  _user_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
declare
  _token uuid;
begin
  -- Check the SUPPLIED _user_id for pending deletion (service_role context has no auth.uid())
  if exists (
    select 1 from private.deletion_status
    where user_id = _user_id
      and status in ('pending', 'auth_deletion_pending', 'database_completed')
  ) then
    raise exception 'Cannot create upload session while account deletion is pending';
  end if;

  if _client_ip is null then
    raise exception 'A trusted client address is required to create an upload session'
      using errcode = '22023';
  end if;

  -- Per-IP only. The Edge Function never forwards a client-supplied address,
  -- and there is no user-id or shared anonymous fallback.
  perform private.consume_upload_session_quota('ip:' || md5(host(_client_ip)));

  insert into private.request_upload_sessions (user_id)
  values (_user_id)
  returning token into _token;

  return _token;
end;
$$;

revoke all on function public.create_request_upload_session(inet, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.create_request_upload_session(inet, uuid) to service_role;

-- ============================================================
-- place_order_v3 (from 20261101120000_policy_acceptance.sql)
-- Checkout uses place_order_v3, NOT place_order_v2.
-- Add deletion check while preserving exact signature including _accept_policies.
-- FIXED: Aggregate quantities by product_id before stock validation to prevent
-- overselling when the same product appears multiple times in the basket.
-- ============================================================
drop function if exists public.place_order_v3(jsonb, text, text, text, text, text, text, text, text, text, text, text, text, boolean);
create or replace function public.place_order_v3(
  _items jsonb, _delivery_method text, _payment_method text,
  _contact_name text, _contact_phone text, _region text, _city text, _area text,
  _street_address text, _landmark text, _instructions text, _notes text,
  _client_reference text default null, _accept_policies boolean default false
) returns table(order_id uuid, order_number text, total numeric)
language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _sub numeric := 0; _fee numeric := 0;
  _oid uuid; _onum text; _ototal numeric;
  _it jsonb; _p record; _qty int; _existing record;
  _agg jsonb; _product_id uuid; _total_qty int; _unit_price numeric; _product_name text;
begin
  if public.has_pending_deletion() then
    raise exception 'Cannot place order while account deletion is pending';
  end if;

  if _uid is null then raise exception 'Please sign in to place an order'; end if;
  if not coalesce(_accept_policies, false) then
    raise exception 'Please accept the Terms and Privacy Policy to place an order';
  end if;
  if not exists (select 1 from public.policy_versions where is_current) then
    raise exception 'Policy acceptance is temporarily unavailable';
  end if;
  if _items is null or jsonb_typeof(_items) <> 'array' then
    raise exception 'Your basket is empty';
  end if;
  if jsonb_array_length(_items) = 0 then raise exception 'Your basket is empty'; end if;
  if _delivery_method not in ('pickup','sunyani','nationwide') then raise exception 'Invalid delivery method'; end if;
  if _payment_method not in ('cash','momo') then raise exception 'Invalid payment method'; end if;
  if coalesce(length(trim(_contact_name)),0) = 0 or coalesce(length(trim(_contact_phone)),0) = 0 then raise exception 'Name and phone are required'; end if;

  if _client_reference is not null and length(trim(_client_reference)) > 0 then
    perform pg_advisory_xact_lock(hashtext(_uid::text || ':' || _client_reference));

    select o.id, o.order_number, o.total into _existing
    from public.orders o
    where o.user_id = _uid and o.client_reference = _client_reference
    limit 1;

    if found then
      perform public.record_checkout_policy_acceptance(_uid, _existing.id, _existing.order_number);
      return query select _existing.id, _existing.order_number, _existing.total;
      return;
    end if;
  end if;

  -- Validate each basket entry's quantity exactly as the original (1..100 per entry)
  for _it in select * from jsonb_array_elements(_items) loop
    _qty := (_it->>'quantity')::int;
    if _qty is null or _qty < 1 or _qty > 100 then raise exception 'Invalid quantity'; end if;
  end loop;

  -- Aggregate quantities by product_id to prevent duplicate-product oversell
  _agg := (
    select jsonb_object_agg(product_id, to_jsonb(qty))
    from (
      select (elem->>'product_id')::uuid as product_id, sum((elem->>'quantity')::int) as qty
      from jsonb_array_elements(_items) as elem
      group by (elem->>'product_id')::uuid
    ) as t
  );

  -- Validate each unique product: lock row, check AGGREGATED stock, compute subtotal
  for _product_id in select (key)::uuid from jsonb_each_text(_agg) loop
    _total_qty := (_agg->>_product_id)::int;
    select * into _p from public.products where id = _product_id and status = 'active' for update;
    if not found then raise exception 'A product in your basket is no longer available'; end if;
    if _p.stock_quantity < _total_qty then raise exception 'Only % left of %', _p.stock_quantity, _p.name; end if;
    _unit_price := case when _p.sale_price is not null and _p.sale_price < _p.price then _p.sale_price else _p.price end;
    _sub := _sub + _total_qty * _unit_price;
  end loop;

  _fee := case _delivery_method when 'pickup' then 0 when 'sunyani' then (case when _sub >= 200 then 0 else 15 end) else 35 end;

  insert into public.orders(user_id, delivery_method, payment_method, delivery_fee, subtotal, total,
    contact_name, contact_phone, region, city, area, street_address, landmark, instructions, notes,
    client_reference)
  values (_uid, _delivery_method, _payment_method, _fee, _sub, _sub + _fee,
    left(trim(_contact_name),100), left(trim(_contact_phone),20), left(_region,60), left(_city,60), left(_area,100),
    left(_street_address,200), left(_landmark,200), left(_instructions,500), left(_notes,500),
    nullif(left(trim(_client_reference),100),''))
  returning public.orders.id, public.orders.order_number, public.orders.total
  into _oid, _onum, _ototal;

  -- Create order_items and decrement stock using aggregated quantities
  for _product_id, _total_qty in select (key)::uuid, (value)::int from jsonb_each_text(_agg) loop
    select * into _p from public.products where id = _product_id;
    if not found then raise exception 'A product in your basket is no longer available'; end if;
    _product_name := _p.name;
    _unit_price := case when _p.sale_price is not null and _p.sale_price < _p.price then _p.sale_price else _p.price end;
    insert into public.order_items(order_id, product_id, product_name, unit_price, quantity, line_total)
    values (_oid, _product_id, _product_name, _unit_price, _total_qty, _total_qty * _unit_price);
    update public.products set stock_quantity = stock_quantity - _total_qty where id = _product_id;
  end loop;

  perform public.record_checkout_policy_acceptance(_uid, _oid, _onum);

  return query select _oid, _onum, _ototal;
end; $$;

revoke all on function public.place_order_v3(
  jsonb, text, text, text, text, text, text, text, text, text, text, text, text, boolean
) from public, anon;
grant execute on function public.place_order_v3(
  jsonb, text, text, text, text, text, text, text, text, text, text, text, text, boolean
) to authenticated;

-- ============================================================
-- report_order_payment (from 20261026120000_order_payment_reporting.sql)
-- ============================================================
drop function if exists public.report_order_payment(uuid);
create or replace function public.report_order_payment(_order_id uuid)
returns table(
  order_id uuid,
  order_number text,
  total numeric,
  payment_status public.payment_status,
  payment_reported_at timestamptz
)
language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _o public.orders%rowtype;
begin
  if public.has_pending_deletion() then
    raise exception 'Cannot report payment while account deletion is pending';
  end if;

  if _uid is null then raise exception 'Please sign in to report a payment'; end if;

  select * into _o
  from public.orders
  where id = _order_id and user_id = _uid
  for update;

  if not found then raise exception 'Order not found'; end if;
  if _o.status = 'cancelled' then raise exception 'This order was cancelled'; end if;
  if _o.payment_method <> 'momo' then raise exception 'This order is not a Mobile Money order'; end if;

  if _o.payment_status = 'paid' then
    return query select _o.id, _o.order_number, _o.total, _o.payment_status, _o.payment_reported_at;
    return;
  end if;

  if _o.payment_reported_at is null then
    update public.orders
      set payment_reported_at = now()
      where id = _o.id
      returning * into _o;
  end if;

  return query select _o.id, _o.order_number, _o.total, _o.payment_status, _o.payment_reported_at;
end; $$;

revoke all on function public.report_order_payment(uuid) from public, anon;
grant execute on function public.report_order_payment(uuid) to authenticated;

-- Notify PostgREST to refresh schema cache
NOTIFY pgrst, 'reload schema';