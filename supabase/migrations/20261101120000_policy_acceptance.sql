create table if not exists public.policy_versions (
  policy_type text not null check (policy_type in ('privacy', 'terms')),
  version text not null check (length(btrim(version)) > 0),
  effective_at timestamptz not null default now(),
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (policy_type, version)
);

create unique index if not exists policy_versions_current_idx
  on public.policy_versions (policy_type)
  where is_current;

insert into public.policy_versions (policy_type, version, effective_at, is_current)
values
  ('privacy', '2026-11-01', '2026-11-01T00:00:00Z'::timestamptz, true),
  ('terms', '2026-11-01', '2026-11-01T00:00:00Z'::timestamptz, true)
on conflict (policy_type, version) do update set is_current = excluded.is_current;

create table if not exists public.policy_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  order_reference text,
  policy_type text not null,
  policy_version text not null,
  context text not null check (context in ('registration', 'checkout')),
  accepted_at timestamptz not null default now(),
  constraint policy_acceptances_policy_fkey
    foreign key (policy_type, policy_version)
    references public.policy_versions (policy_type, version),
  constraint policy_acceptances_subject_check check (
    (context = 'registration' and user_id is not null and order_id is null and order_reference is null)
    or (context = 'checkout' and order_reference is not null)
  ),
  constraint policy_acceptances_reference_check check (
    order_reference is null or length(btrim(order_reference)) > 0
  )
);

create unique index if not exists policy_acceptances_registration_idx
  on public.policy_acceptances (user_id, policy_type, policy_version)
  where context = 'registration' and user_id is not null;

create unique index if not exists policy_acceptances_checkout_idx
  on public.policy_acceptances (order_reference, policy_type)
  where context = 'checkout' and order_reference is not null;

create index if not exists policy_acceptances_user_idx
  on public.policy_acceptances (user_id, accepted_at desc);

create index if not exists policy_acceptances_order_idx
  on public.policy_acceptances (order_id)
  where order_id is not null;

alter table public.policy_versions enable row level security;
alter table public.policy_acceptances enable row level security;

revoke all on public.policy_versions from anon, authenticated;
grant select on public.policy_versions to anon, authenticated;
grant all on public.policy_versions to service_role;

drop policy if exists "public read policy versions" on public.policy_versions;
create policy "public read policy versions" on public.policy_versions
  for select to anon, authenticated
  using (true);

revoke all on public.policy_acceptances from anon, authenticated;
grant select on public.policy_acceptances to authenticated;
grant all on public.policy_acceptances to service_role;

drop policy if exists "own policy acceptances read" on public.policy_acceptances;
create policy "own policy acceptances read" on public.policy_acceptances
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "staff read policy acceptances" on public.policy_acceptances;
create policy "staff read policy acceptances" on public.policy_acceptances
  for select to authenticated
  using (public.has_permission(auth.uid(), 'manage_orders'));

create or replace function public.record_checkout_policy_acceptance(
  _user_id uuid,
  _order_id uuid,
  _order_reference text
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if _order_reference is null or length(btrim(_order_reference)) = 0 then
    raise exception 'Order reference is required';
  end if;

  if not exists (select 1 from public.policy_versions where is_current) then
    raise exception 'Policy acceptance is temporarily unavailable';
  end if;

  insert into public.policy_acceptances (
    user_id,
    order_id,
    order_reference,
    policy_type,
    policy_version,
    context,
    accepted_at
  )
  select
    _user_id,
    _order_id,
    _order_reference,
    pv.policy_type,
    pv.version,
    'checkout',
    now()
  from public.policy_versions pv
  where pv.is_current
  on conflict do nothing;
end; $$;

revoke all on function public.record_checkout_policy_acceptance(uuid, uuid, text)
  from public, anon, authenticated;

create or replace function public.record_registration_policy_acceptance()
returns table(policy_type text, policy_version text, accepted_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
begin
  if _uid is null then
    raise exception 'Please sign in to record your acceptance';
  end if;

  if not exists (select 1 from public.policy_versions where is_current) then
    raise exception 'Policy acceptance is temporarily unavailable';
  end if;

  insert into public.policy_acceptances (
    user_id,
    policy_type,
    policy_version,
    context,
    accepted_at
  )
  select
    _uid,
    pv.policy_type,
    pv.version,
    'registration',
    now()
  from public.policy_versions pv
  where pv.is_current
  on conflict do nothing;

  return query
  select pa.policy_type, pa.policy_version, pa.accepted_at
  from public.policy_acceptances pa
  where pa.user_id = _uid and pa.context = 'registration'
  order by pa.policy_type;
end; $$;

revoke all on function public.record_registration_policy_acceptance() from public, anon;
grant execute on function public.record_registration_policy_acceptance() to authenticated;

create or replace function public.record_new_user_policy_acceptance()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.raw_user_meta_data ->> 'policy_acceptance', 'false') <> 'true' then
    return new;
  end if;

  insert into public.policy_acceptances (
    user_id,
    policy_type,
    policy_version,
    context,
    accepted_at
  )
  select
    new.id,
    pv.policy_type,
    pv.version,
    'registration',
    now()
  from public.policy_versions pv
  where pv.is_current
  on conflict do nothing;

  return new;
end; $$;

revoke all on function public.record_new_user_policy_acceptance()
  from public, anon, authenticated;

drop trigger if exists on_auth_user_policy_acceptance on auth.users;
create trigger on_auth_user_policy_acceptance
  after insert on auth.users
  for each row execute function public.record_new_user_policy_acceptance();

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
begin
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

  for _it in select * from jsonb_array_elements(_items) loop
    _qty := (_it->>'quantity')::int;
    if _qty is null or _qty < 1 or _qty > 100 then raise exception 'Invalid quantity'; end if;
    select * into _p from public.products where id = (_it->>'product_id')::uuid and status = 'active' for update;
    if not found then raise exception 'A product in your basket is no longer available'; end if;
    if _p.stock_quantity < _qty then raise exception 'Only % left of %', _p.stock_quantity, _p.name; end if;
    _sub := _sub + _qty * (case when _p.sale_price is not null and _p.sale_price < _p.price then _p.sale_price else _p.price end);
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

  for _it in select * from jsonb_array_elements(_items) loop
    _qty := (_it->>'quantity')::int;
    select * into _p from public.products where id = (_it->>'product_id')::uuid;
    if not found then raise exception 'A product in your basket is no longer available'; end if;
    insert into public.order_items(order_id, product_id, product_name, unit_price, quantity, line_total)
    values (_oid, _p.id, _p.name,
      case when _p.sale_price is not null and _p.sale_price < _p.price then _p.sale_price else _p.price end, _qty,
      _qty * (case when _p.sale_price is not null and _p.sale_price < _p.price then _p.sale_price else _p.price end));
    update public.products set stock_quantity = stock_quantity - _qty where id = _p.id;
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

revoke all on function public.place_order_v2(
  jsonb, text, text, text, text, text, text, text, text, text, text, text, text
) from authenticated;

revoke all on function public.place_order(
  jsonb, text, text, text, text, text, text, text, text, text, text, text
) from authenticated;
