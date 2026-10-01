create or replace function public.place_order(
  _items jsonb, _delivery_method text, _payment_method text,
  _contact_name text, _contact_phone text, _region text, _city text, _area text,
  _street_address text, _landmark text, _instructions text, _notes text
) returns table(order_id uuid, order_number text, total numeric)
language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _sub numeric := 0; _fee numeric := 0;
  _oid uuid; _onum text;
  _it jsonb; _p record; _qty int;
begin
  if _uid is null then raise exception 'Please sign in to place an order'; end if;
  if _items is null or jsonb_array_length(_items) = 0 then raise exception 'Your basket is empty'; end if;
  if _delivery_method not in ('pickup','sunyani','nationwide') then raise exception 'Invalid delivery method'; end if;
  if _payment_method not in ('cash','momo') then raise exception 'Invalid payment method'; end if;
  if coalesce(length(trim(_contact_name)),0) = 0 or coalesce(length(trim(_contact_phone)),0) = 0 then raise exception 'Name and phone are required'; end if;

  for _it in select * from jsonb_array_elements(_items) loop
    _qty := (_it->>'quantity')::int;
    if _qty is null or _qty < 1 or _qty > 100 then raise exception 'Invalid quantity'; end if;
    select * into _p from products where id = (_it->>'product_id')::uuid and status = 'active' for update;
    if not found then raise exception 'A product in your basket is no longer available'; end if;
    if _p.stock_quantity < _qty then raise exception 'Only % left of %', _p.stock_quantity, _p.name; end if;
    _sub := _sub + _qty * (case when _p.sale_price is not null and _p.sale_price < _p.price then _p.sale_price else _p.price end);
  end loop;

  _fee := case _delivery_method when 'pickup' then 0 when 'sunyani' then (case when _sub >= 200 then 0 else 15 end) else 35 end;

  insert into orders(user_id, delivery_method, payment_method, delivery_fee, subtotal, total,
    contact_name, contact_phone, region, city, area, street_address, landmark, instructions, notes)
  values (_uid, _delivery_method, _payment_method, _fee, _sub, _sub + _fee,
    left(trim(_contact_name),100), left(trim(_contact_phone),20), left(_region,60), left(_city,60), left(_area,100),
    left(_street_address,200), left(_landmark,200), left(_instructions,500), left(_notes,500))
  returning id, orders.order_number into _oid, _onum;

  for _it in select * from jsonb_array_elements(_items) loop
    _qty := (_it->>'quantity')::int;
    select * into _p from products where id = (_it->>'product_id')::uuid;
    insert into order_items(order_id, product_id, product_name, unit_price, quantity, line_total)
    values (_oid, _p.id, _p.name,
      case when _p.sale_price is not null and _p.sale_price < _p.price then _p.sale_price else _p.price end, _qty,
      _qty * (case when _p.sale_price is not null and _p.sale_price < _p.price then _p.sale_price else _p.price end));
    update products set stock_quantity = stock_quantity - _qty where id = _p.id;
  end loop;

  return query select _oid, _onum, _sub + _fee;
end; $$;
revoke all on function public.place_order(jsonb,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
grant execute on function public.place_order(jsonb,text,text,text,text,text,text,text,text,text,text,text) to authenticated;