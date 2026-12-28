-- iAURA is an online shop: store pickup is removed and Kumasi joins Accra and Sunyani.
-- Delivery to Accra, Kumasi and Sunyani is GHS 20, free from GHS 350. Anywhere else is agreed
-- with the customer after ordering (stored as 0). Only the delivery-method list and the fee
-- rule change; everything else is the same as the supplier-fulfilment version of this function.
-- Old orders that used 'pickup' stay valid; they are simply no longer created.
-- Apply to STAGING (jjaienicmmsanokfyhxl) first. Production only after explicit approval.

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
  _oi uuid; _sup record;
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
  if _delivery_method not in ('sunyani','accra','kumasi','nationwide') then raise exception 'Invalid delivery method'; end if;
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
    _total_qty := (_agg->>(_product_id::text))::int;
    select * into _p from public.products where id = _product_id and status = 'active' for update;
    if not found then raise exception 'A product in your basket is no longer available'; end if;
    if _p.fulfilment_type = 'supplier' then
      if _total_qty > 10 then raise exception 'You can order at most 10 of % at a time', _p.name; end if;
    elsif _p.stock_quantity < _total_qty then
      raise exception 'Only % left of %', _p.stock_quantity, _p.name;
    end if;
    _unit_price := case when _p.sale_price is not null and _p.sale_price < _p.price then _p.sale_price else _p.price end;
    _sub := _sub + _total_qty * _unit_price;
  end loop;

  -- Nationwide is stored as 0 and agreed with the customer after ordering.
  _fee := case when _delivery_method in ('sunyani','accra','kumasi') and _sub < 350 then 20 else 0 end;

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
    values (_oid, _product_id, _product_name, _unit_price, _total_qty, _total_qty * _unit_price)
    returning id into _oi;
    if _p.fulfilment_type = 'supplier' then
      -- Supplier-fulfilled: no stock is held; record the supplier job (admin-only table).
      select ps.supplier_name, ps.supplier_phone, ps.cost_price into _sup
      from public.product_suppliers ps where ps.product_id = _product_id;
      insert into public.order_supplier_items(order_item_id, order_id, supplier_name, supplier_phone, unit_cost)
      values (_oi, _oid, _sup.supplier_name, _sup.supplier_phone, _sup.cost_price);
    else
      update public.products set stock_quantity = stock_quantity - _total_qty where id = _product_id;
    end if;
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
