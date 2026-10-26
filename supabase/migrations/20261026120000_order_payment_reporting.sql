alter table public.orders
  add column if not exists payment_reported_at timestamptz,
  add column if not exists client_reference text;

create unique index if not exists orders_user_client_reference_idx
  on public.orders (user_id, client_reference)
  where client_reference is not null;

create index if not exists orders_payment_reported_idx
  on public.orders (payment_reported_at)
  where payment_reported_at is not null;

create or replace function public.place_order_v2(
  _items jsonb, _delivery_method text, _payment_method text,
  _contact_name text, _contact_phone text, _region text, _city text, _area text,
  _street_address text, _landmark text, _instructions text, _notes text,
  _client_reference text default null
) returns table(order_id uuid, order_number text, total numeric)
language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _sub numeric := 0; _fee numeric := 0;
  _oid uuid; _onum text; _ototal numeric;
  _it jsonb; _p record; _qty int; _existing record;
begin
  if _uid is null then raise exception 'Please sign in to place an order'; end if;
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

  return query select _oid, _onum, _ototal;
end; $$;

revoke all on function public.place_order_v2(jsonb,text,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
grant execute on function public.place_order_v2(jsonb,text,text,text,text,text,text,text,text,text,text,text,text) to authenticated;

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
