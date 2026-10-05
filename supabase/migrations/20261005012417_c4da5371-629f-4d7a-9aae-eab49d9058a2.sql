alter type public.app_role add value if not exists 'super_admin';

drop policy if exists "own orders insert" on public.orders;
drop policy if exists "own order items insert" on public.order_items;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language plpgsql stable security definer set search_path = public as $$
begin
  return exists (select 1 from user_roles where user_id = _user_id
    and (role = _role or (_role::text in ('admin','staff') and role::text = 'super_admin')
         or (_role::text = 'staff' and role::text = 'admin')));
end; $$;

create or replace function public.has_permission(_user_id uuid, _perm text)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare _r text;
begin
  for _r in select role::text from user_roles where user_id = _user_id loop
    if _r = 'super_admin' then return true; end if;
    if _r = 'admin' and _perm <> 'manage_admins' then return true; end if;
    if _r = 'staff' and _perm in ('manage_orders','manage_repairs','manage_messages') then return true; end if;
  end loop;
  return false;
end; $$;
grant execute on function public.has_permission(uuid, text) to authenticated;

create or replace function public.my_admin_role()
returns text language plpgsql stable security definer set search_path = public as $$
declare _r text;
begin
  select role::text into _r from user_roles where user_id = auth.uid() and role::text in ('super_admin','admin','staff')
  order by case role::text when 'super_admin' then 1 when 'admin' then 2 else 3 end limit 1;
  return _r;
end; $$;
grant execute on function public.my_admin_role() to authenticated;

-- staff operational access
create policy "staff manage orders" on public.orders for all to authenticated
  using (public.has_permission(auth.uid(),'manage_orders')) with check (public.has_permission(auth.uid(),'manage_orders'));
create policy "staff read order items" on public.order_items for select to authenticated
  using (public.has_permission(auth.uid(),'manage_orders'));
create policy "staff manage repairs" on public.repair_requests for all to authenticated
  using (public.has_permission(auth.uid(),'manage_repairs')) with check (public.has_permission(auth.uid(),'manage_repairs'));
create policy "staff manage trade ins" on public.trade_in_requests for all to authenticated
  using (public.has_permission(auth.uid(),'manage_repairs')) with check (public.has_permission(auth.uid(),'manage_repairs'));
create policy "staff manage sell requests" on public.sell_requests for all to authenticated
  using (public.has_permission(auth.uid(),'manage_repairs')) with check (public.has_permission(auth.uid(),'manage_repairs'));
create policy "staff read messages" on public.contact_messages for select to authenticated
  using (public.has_permission(auth.uid(),'manage_messages'));
create policy "staff update messages" on public.contact_messages for update to authenticated
  using (public.has_permission(auth.uid(),'manage_messages')) with check (public.has_permission(auth.uid(),'manage_messages'));

create policy "admins read profiles" on public.profiles for select to authenticated
  using (public.has_permission(auth.uid(),'manage_customers'));

drop policy if exists "admins manage roles" on public.user_roles;
create policy "super admins manage roles" on public.user_roles for all to authenticated
  using (public.has_permission(auth.uid(),'manage_admins')) with check (public.has_permission(auth.uid(),'manage_admins'));

-- activity log
create table public.admin_activity (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  resource text not null,
  resource_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
grant select on public.admin_activity to authenticated;
grant all on public.admin_activity to service_role;
alter table public.admin_activity enable row level security;
create policy "admins read activity" on public.admin_activity for select to authenticated
  using (public.has_permission(auth.uid(),'view_reports'));
create index admin_activity_created_idx on public.admin_activity(created_at desc);

create or replace function public.log_admin_activity()
returns trigger language plpgsql security definer set search_path = public as $$
declare _act text; _det jsonb := '{}'::jsonb; _id text;
begin
  if auth.uid() is null or not exists (select 1 from user_roles where user_id = auth.uid() and role::text in ('super_admin','admin','staff')) then
    return coalesce(new, old);
  end if;
  if tg_op = 'INSERT' then _act := 'created'; _id := new.id::text;
  elsif tg_op = 'DELETE' then _act := 'deleted'; _id := old.id::text;
  else
    _act := 'updated'; _id := new.id::text;
    if tg_table_name = 'products' then
      if new.stock_quantity is distinct from old.stock_quantity then _act := 'stock_changed';
        _det := jsonb_build_object('from', old.stock_quantity, 'to', new.stock_quantity); end if;
      if new.status is distinct from old.status then _act := 'status_' || new.status::text; end if;
    elsif tg_table_name in ('orders','repair_requests','trade_in_requests','sell_requests') then
      if new.status is distinct from old.status then _act := 'status_changed';
        _det := jsonb_build_object('from', old.status::text, 'to', new.status::text); end if;
    elsif tg_table_name = 'reviews' then
      if new.is_published is distinct from old.is_published then _act := case when new.is_published then 'published' else 'hidden' end; end if;
    end if;
  end if;
  insert into admin_activity(actor_id, action, resource, resource_id, details)
  values (auth.uid(), _act, tg_table_name, _id, _det);
  return coalesce(new, old);
end; $$;

create trigger log_products after insert or update or delete on public.products for each row execute function public.log_admin_activity();
create trigger log_categories after insert or update or delete on public.categories for each row execute function public.log_admin_activity();
create trigger log_orders after update on public.orders for each row execute function public.log_admin_activity();
create trigger log_repairs after update on public.repair_requests for each row execute function public.log_admin_activity();
create trigger log_tradeins after update on public.trade_in_requests for each row execute function public.log_admin_activity();
create trigger log_sells after update on public.sell_requests for each row execute function public.log_admin_activity();
create trigger log_reviews after update or delete on public.reviews for each row execute function public.log_admin_activity();
create trigger log_roles after insert or delete on public.user_roles for each row execute function public.log_admin_activity();

-- order status safety + restock on cancel
create or replace function public.guard_order_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare _ok boolean;
begin
  if new.status = old.status then return new; end if;
  _ok := case old.status::text
    when 'pending' then new.status::text in ('confirmed','processing','cancelled')
    when 'confirmed' then new.status::text in ('processing','shipped','cancelled')
    when 'processing' then new.status::text in ('shipped','delivered','cancelled')
    when 'shipped' then new.status::text in ('delivered')
    else false end;
  if not _ok then raise exception 'Cannot change order from % to %', old.status, new.status; end if;
  if new.status::text = 'cancelled' then
    update products p set stock_quantity = p.stock_quantity + oi.quantity
    from order_items oi where oi.order_id = new.id and oi.product_id = p.id;
  end if;
  return new;
end; $$;
create trigger orders_status_guard before update of status on public.orders for each row execute function public.guard_order_status();