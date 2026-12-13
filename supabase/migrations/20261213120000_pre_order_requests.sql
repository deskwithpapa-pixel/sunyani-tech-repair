-- Pre-order requests: customers ask iAURA to bring an item in, or to
-- reserve an item the owner posted as available for pre-order.
-- Inserts go only through the submit_pre_order_request() function.

create table if not exists public.pre_order_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  tracking_code text not null unique,
  customer_name text not null check (char_length(customer_name) between 1 and 100),
  phone text not null check (char_length(phone) between 1 and 20),
  email text check (email is null or char_length(email) <= 255),
  item_name text not null check (char_length(item_name) between 1 and 200),
  details text check (details is null or char_length(details) <= 1000),
  product_id uuid references public.products(id) on delete set null,
  quantity integer not null default 1 check (quantity between 1 and 99),
  status public.request_status not null default 'submitted',
  admin_notes text check (admin_notes is null or char_length(admin_notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists pre_order_requests_created_idx
  on public.pre_order_requests (created_at desc);
create index if not exists pre_order_requests_phone_idx
  on public.pre_order_requests (phone, created_at desc);

alter table public.pre_order_requests enable row level security;

drop policy if exists "own pre-order requests read" on public.pre_order_requests;
create policy "own pre-order requests read" on public.pre_order_requests
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "staff manage pre-order requests" on public.pre_order_requests;
create policy "staff manage pre-order requests" on public.pre_order_requests
  for all to authenticated
  using (public.has_permission(auth.uid(), 'manage_repairs'))
  with check (public.has_permission(auth.uid(), 'manage_repairs'));

drop trigger if exists pre_order_requests_updated_at on public.pre_order_requests;
create trigger pre_order_requests_updated_at
  before update on public.pre_order_requests
  for each row execute function public.update_updated_at_column();

revoke all on table public.pre_order_requests from public, anon, authenticated;
grant select on table public.pre_order_requests to authenticated;
grant update (status, admin_notes) on table public.pre_order_requests to authenticated;
grant all on table public.pre_order_requests to service_role;

create or replace function public.submit_pre_order_request(
  _customer_name text,
  _phone text,
  _email text default null,
  _item_name text default null,
  _details text default null,
  _product_id uuid default null,
  _quantity integer default 1
) returns table(tracking_code text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  _uid uuid := auth.uid();
  _code text;
  _name text := left(trim(coalesce(_customer_name, '')), 100);
  _tel text := left(trim(coalesce(_phone, '')), 20);
  _item text := left(trim(coalesce(_item_name, '')), 200);
  _qty integer := greatest(1, least(coalesce(_quantity, 1), 99));
begin
  if _name = '' or _tel = '' then
    raise exception 'Name and phone are required';
  end if;
  if _item = '' then
    raise exception 'Tell us which item you want';
  end if;
  if (
    select count(*) from public.pre_order_requests r
    where r.phone = _tel and r.created_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'Too many requests. Please try again later.';
  end if;
  if _product_id is not null and not exists (select 1 from public.products p where p.id = _product_id) then
    _product_id := null;
  end if;

  _code := 'PO-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  insert into public.pre_order_requests
    (user_id, tracking_code, customer_name, phone, email, item_name, details, product_id, quantity)
  values
    (_uid, _code, _name, _tel, nullif(left(trim(coalesce(_email, '')), 255), ''), _item,
     nullif(left(trim(coalesce(_details, '')), 1000), ''), _product_id, _qty);
  return query select _code;
end;
$$;

revoke all on function public.submit_pre_order_request(text, text, text, text, text, uuid, integer)
  from public, anon, authenticated;
grant execute on function public.submit_pre_order_request(text, text, text, text, text, uuid, integer)
  to anon, authenticated;
