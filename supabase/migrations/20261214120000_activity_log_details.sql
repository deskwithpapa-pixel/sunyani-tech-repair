-- Activity log: record WHO did WHAT to WHICH item, in plain terms.
-- Replaces the logging function so each entry also carries the item's name or
-- reference, the person's name and role at that moment, and every field that
-- changed (for example price, stock, status, payment). Refunds and
-- cancellations get their own actions. Only super admins can read the log.

create or replace function public.log_admin_activity()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  _row jsonb;
  _old jsonb;
  _id text;
  _by text;
  _role text;
  _label text;
  _changes jsonb := '{}'::jsonb;
  _f text;
  _acts text[] := '{}';
  _dets jsonb[] := '{}';
  _base jsonb;
  _i int;
begin
  if auth.uid() is null then
    return coalesce(new, old);
  end if;
  select role::text into _role from user_roles
    where user_id = auth.uid() and role::text in ('super_admin','admin','staff')
    order by case role::text when 'super_admin' then 1 when 'admin' then 2 else 3 end limit 1;
  if _role is null then
    return coalesce(new, old);
  end if;

  _by := coalesce(
    (select nullif(trim(full_name), '') from profiles where id = auth.uid()),
    (select email from auth.users where id = auth.uid()),
    'Staff');

  if tg_op = 'DELETE' then _row := to_jsonb(old); else _row := to_jsonb(new); end if;
  _id := _row->>'id';
  if tg_op = 'UPDATE' then _old := to_jsonb(old); end if;

  _label := case tg_table_name
    when 'products' then _row->>'name'
    when 'categories' then _row->>'name'
    when 'orders' then _row->>'order_number'
    when 'repair_requests' then concat_ws(' · ', _row->>'tracking_code', _row->>'customer_name')
    when 'trade_in_requests' then concat_ws(' · ', _row->>'tracking_code', _row->>'customer_name')
    when 'sell_requests' then concat_ws(' · ', _row->>'tracking_code', _row->>'customer_name')
    when 'pre_order_requests' then concat_ws(' · ', _row->>'tracking_code', _row->>'item_name')
    when 'contact_messages' then concat_ws(' · ', _row->>'name', _row->>'subject')
    when 'reviews' then (select name from products where id = (_row->>'product_id')::uuid)
    when 'user_roles' then concat_ws(' · ',
      (select email from auth.users where id = (_row->>'user_id')::uuid), _row->>'role')
    else null end;

  _base := jsonb_build_object('label', _label, 'by', _by, 'role', _role);

  if tg_op = 'INSERT' then
    _acts := array['created']; _dets := array[_base];
  elsif tg_op = 'DELETE' then
    _acts := array['deleted']; _dets := array[_base];
  else
    if tg_table_name = 'products' then
      foreach _f in array array['price','sale_price','stock_quantity','status','is_original','is_preorder','is_featured','name'] loop
        if _row->_f is distinct from _old->_f then
          _changes := _changes || jsonb_build_object(_f, jsonb_build_object('from', _old->_f, 'to', _row->_f));
        end if;
      end loop;
      if _changes ? 'status' then
        _acts := array_append(_acts, (('status_' || (_row->>'status')))::text);
        _dets := array_append(_dets, (_base || jsonb_build_object('changes', _changes,
          'from', _old->>'status', 'to', _row->>'status'))::jsonb);
      elsif _changes ? 'stock_quantity' then
        _acts := array_append(_acts, ('stock_changed')::text);
        _dets := array_append(_dets, (_base || jsonb_build_object('changes', _changes,
          'from', _old->'stock_quantity', 'to', _row->'stock_quantity'))::jsonb);
      elsif _changes ? 'price' or _changes ? 'sale_price' then
        _acts := array_append(_acts, ('price_changed')::text);
        _dets := array_append(_dets, (_base || jsonb_build_object('changes', _changes))::jsonb);
      else
        _acts := array_append(_acts, ('updated')::text);
        _dets := array_append(_dets, (_base || jsonb_build_object('changes', _changes))::jsonb);
      end if;
    elsif tg_table_name = 'orders' then
      if _row->>'status' is distinct from _old->>'status' then
        _acts := array_append(_acts, (case when _row->>'status' = 'cancelled' then 'order_cancelled' else 'status_changed' end)::text);
        _dets := array_append(_dets, (_base || jsonb_build_object('from', _old->>'status', 'to', _row->>'status'))::jsonb);
      end if;
      if _row->>'payment_status' is distinct from _old->>'payment_status' then
        _acts := array_append(_acts, (case when _row->>'payment_status' = 'refunded' then 'order_refunded' else 'payment_changed' end)::text);
        _dets := array_append(_dets, (_base || jsonb_build_object('from', _old->>'payment_status', 'to', _row->>'payment_status'))::jsonb);
      end if;
      if cardinality(_acts) = 0 then
        _acts := array['updated']; _dets := array[_base];
      end if;
    elsif tg_table_name in ('repair_requests','trade_in_requests','sell_requests','pre_order_requests') then
      if _row->>'status' is distinct from _old->>'status' then
        _acts := array['status_changed'];
        _dets := array[_base || jsonb_build_object('from', _old->>'status', 'to', _row->>'status')];
      elsif _row->>'admin_notes' is distinct from _old->>'admin_notes' then
        _acts := array['note_updated']; _dets := array[_base];
      else
        _acts := array['updated']; _dets := array[_base];
      end if;
    elsif tg_table_name = 'reviews' then
      if _row->>'is_published' is distinct from _old->>'is_published' then
        _acts := array[case when (_row->>'is_published')::boolean then 'published' else 'hidden' end];
      else
        _acts := array['updated'];
      end if;
      _dets := array[_base];
    elsif tg_table_name = 'contact_messages' then
      _acts := array[case when (_row->>'is_handled')::boolean then 'marked_handled' else 'updated' end];
      _dets := array[_base];
    else
      _acts := array['updated']; _dets := array[_base];
    end if;
  end if;

  for _i in 1 .. coalesce(cardinality(_acts), 0) loop
    insert into admin_activity(actor_id, action, resource, resource_id, details)
    values (auth.uid(), _acts[_i], tg_table_name, _id, _dets[_i]);
  end loop;
  return coalesce(new, old);
end; $$;

revoke execute on function public.log_admin_activity() from public, anon, authenticated;

drop trigger if exists log_preorders on public.pre_order_requests;
create trigger log_preorders after update on public.pre_order_requests
  for each row execute function public.log_admin_activity();
drop trigger if exists log_messages on public.contact_messages;
create trigger log_messages after update on public.contact_messages
  for each row execute function public.log_admin_activity();

-- Only super admins read the log.
drop policy if exists "admins read activity" on public.admin_activity;
drop policy if exists "super admins read activity" on public.admin_activity;
create policy "super admins read activity" on public.admin_activity
  for select to authenticated
  using (public.has_permission(auth.uid(), 'manage_admins'));
