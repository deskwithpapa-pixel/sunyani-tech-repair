
-- ============ enums ============
create type public.app_role as enum ('admin','staff','customer');
create type public.product_status as enum ('draft','active','archived');
create type public.order_status as enum ('pending','confirmed','processing','shipped','delivered','cancelled');
create type public.payment_status as enum ('unpaid','paid','refunded','failed');
create type public.request_status as enum ('submitted','reviewing','quoted','accepted','in_progress','ready','completed','declined','cancelled');

-- ============ shared trigger fn ============
create or replace function public.update_updated_at_column()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

-- ============ profiles ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  whatsapp text,
  referral_code text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create trigger profiles_updated_at before update on public.profiles for each row execute function public.update_updated_at_column();

-- ============ roles ============
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "own roles read" on public.user_roles for select to authenticated using (auth.uid() = user_id);
create policy "admins read roles" on public.user_roles for select to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admins manage roles" on public.user_roles for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

-- ============ new user trigger ============
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone, referral_code)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name',''),
    coalesce(new.raw_user_meta_data->>'phone',''),
    upper(substr(replace(new.id::text,'-',''),1,8))
  )
  on conflict (id) do nothing;
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ============ categories ============
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  icon text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "public read categories" on public.categories for select to anon, authenticated using (is_active);
create policy "admins manage categories" on public.categories for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create trigger categories_updated_at before update on public.categories for each row execute function public.update_updated_at_column();

-- ============ products ============
create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text unique,
  slug text not null unique,
  name text not null,
  category_id uuid references public.categories(id) on delete set null,
  brand text,
  description text,
  specifications jsonb not null default '{}'::jsonb,
  price numeric(12,2) not null check (price >= 0),
  sale_price numeric(12,2) check (sale_price >= 0),
  stock_quantity int not null default 0 check (stock_quantity >= 0),
  images text[] not null default '{}',
  status public.product_status not null default 'draft',
  is_featured boolean not null default false,
  is_flash_deal boolean not null default false,
  flash_deal_ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products(category_id);
create index products_status_idx on public.products(status);
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "public read active products" on public.products for select to anon, authenticated using (status = 'active');
create policy "admins read all products" on public.products for select to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admins manage products" on public.products for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create trigger products_updated_at before update on public.products for each row execute function public.update_updated_at_column();

-- ============ addresses ============
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text,
  full_name text not null,
  phone text not null,
  region text not null,
  city text not null,
  area text,
  street_address text not null,
  landmark text,
  instructions text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.addresses to authenticated;
grant all on public.addresses to service_role;
alter table public.addresses enable row level security;
create policy "own addresses" on public.addresses for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create trigger addresses_updated_at before update on public.addresses for each row execute function public.update_updated_at_column();

-- ============ orders ============
create sequence public.order_number_seq start 1000;
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_number text not null unique default ('IA-' || nextval('public.order_number_seq')::text),
  status public.order_status not null default 'pending',
  payment_status public.payment_status not null default 'unpaid',
  payment_method text,
  delivery_method text not null default 'delivery',
  delivery_fee numeric(12,2) not null default 0,
  subtotal numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  contact_name text,
  contact_phone text,
  region text,
  city text,
  area text,
  street_address text,
  landmark text,
  instructions text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert on public.orders to authenticated;
grant update, delete on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "own orders read" on public.orders for select to authenticated using (auth.uid() = user_id);
create policy "own orders insert" on public.orders for insert to authenticated with check (auth.uid() = user_id);
create policy "admins read orders" on public.orders for select to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admins manage orders" on public.orders for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create trigger orders_updated_at before update on public.orders for each row execute function public.update_updated_at_column();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(12,2) not null,
  quantity int not null check (quantity > 0),
  line_total numeric(12,2) not null,
  created_at timestamptz not null default now()
);
create index order_items_order_idx on public.order_items(order_id);
grant select, insert on public.order_items to authenticated;
grant all on public.order_items to service_role;
alter table public.order_items enable row level security;
create policy "own order items read" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "own order items insert" on public.order_items for insert to authenticated
  with check (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "admins manage order items" on public.order_items for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

-- ============ wishlist ============
create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);
grant select, insert, delete on public.wishlist_items to authenticated;
grant all on public.wishlist_items to service_role;
alter table public.wishlist_items enable row level security;
create policy "own wishlist" on public.wishlist_items for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============ reviews ============
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  title text,
  comment text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index reviews_product_idx on public.reviews(product_id);
grant select on public.reviews to anon, authenticated;
grant insert, update, delete on public.reviews to authenticated;
grant all on public.reviews to service_role;
alter table public.reviews enable row level security;
create policy "public read published reviews" on public.reviews for select to anon, authenticated using (is_published);
create policy "own reviews read" on public.reviews for select to authenticated using (auth.uid() = user_id);
create policy "own reviews write" on public.reviews for insert to authenticated with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.order_items oi join public.orders o on o.id = oi.order_id
    where oi.product_id = reviews.product_id and o.user_id = auth.uid() and o.status = 'delivered'
  )
);
create policy "own reviews update" on public.reviews for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "admins manage reviews" on public.reviews for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create trigger reviews_updated_at before update on public.reviews for each row execute function public.update_updated_at_column();

-- ============ repair requests ============
create table public.repair_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  tracking_code text not null unique default ('RP-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8))),
  customer_name text not null,
  phone text not null,
  email text,
  device_brand text not null,
  device_model text,
  issue text not null,
  description text,
  preferred_date date,
  photo_url text,
  status public.request_status not null default 'submitted',
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert on public.repair_requests to authenticated;
grant insert on public.repair_requests to anon;
grant all on public.repair_requests to service_role;
alter table public.repair_requests enable row level security;
create policy "anyone can submit repairs" on public.repair_requests for insert to anon, authenticated with check (true);
create policy "own repairs read" on public.repair_requests for select to authenticated using (auth.uid() = user_id);
create policy "admins manage repairs" on public.repair_requests for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create trigger repair_requests_updated_at before update on public.repair_requests for each row execute function public.update_updated_at_column();

-- ============ trade-in requests ============
create table public.trade_in_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  tracking_code text not null unique default ('TI-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8))),
  customer_name text not null,
  phone text not null,
  email text,
  device_brand text not null,
  device_model text not null,
  storage text,
  condition text not null,
  accessories text,
  faults text,
  photo_url text,
  status public.request_status not null default 'submitted',
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert on public.trade_in_requests to authenticated;
grant insert on public.trade_in_requests to anon;
grant all on public.trade_in_requests to service_role;
alter table public.trade_in_requests enable row level security;
create policy "anyone can submit trade-ins" on public.trade_in_requests for insert to anon, authenticated with check (true);
create policy "own trade-ins read" on public.trade_in_requests for select to authenticated using (auth.uid() = user_id);
create policy "admins manage trade-ins" on public.trade_in_requests for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create trigger trade_in_requests_updated_at before update on public.trade_in_requests for each row execute function public.update_updated_at_column();

-- ============ sell requests (buy & sell) ============
create table public.sell_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  tracking_code text not null unique default ('SL-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8))),
  customer_name text not null,
  phone text not null,
  email text,
  device_brand text not null,
  device_model text not null,
  storage text,
  condition text not null,
  asking_price numeric(12,2),
  faults text,
  photo_url text,
  status public.request_status not null default 'submitted',
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert on public.sell_requests to authenticated;
grant insert on public.sell_requests to anon;
grant all on public.sell_requests to service_role;
alter table public.sell_requests enable row level security;
create policy "anyone can submit sell requests" on public.sell_requests for insert to anon, authenticated with check (true);
create policy "own sell requests read" on public.sell_requests for select to authenticated using (auth.uid() = user_id);
create policy "admins manage sell requests" on public.sell_requests for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create trigger sell_requests_updated_at before update on public.sell_requests for each row execute function public.update_updated_at_column();

-- ============ contact messages ============
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  phone text,
  subject text,
  message text not null,
  is_handled boolean not null default false,
  created_at timestamptz not null default now()
);
grant insert on public.contact_messages to anon, authenticated;
grant select, update on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;
alter table public.contact_messages enable row level security;
create policy "anyone can send a message" on public.contact_messages for insert to anon, authenticated with check (true);
create policy "admins read messages" on public.contact_messages for select to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admins update messages" on public.contact_messages for update to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

-- ============ referrals ============
create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users(id) on delete cascade,
  referred_user_id uuid references auth.users(id) on delete set null,
  referral_code text not null,
  status text not null default 'pending',
  qualifying_order_id uuid references public.orders(id) on delete set null,
  reward_status text not null default 'none',
  reward_amount numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.referrals to authenticated;
grant all on public.referrals to service_role;
alter table public.referrals enable row level security;
create policy "own referrals read" on public.referrals for select to authenticated using (auth.uid() = referrer_id);
create policy "admins manage referrals" on public.referrals for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create trigger referrals_updated_at before update on public.referrals for each row execute function public.update_updated_at_column();

-- ============ affiliates ============
create table public.affiliates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  affiliate_code text not null unique,
  status text not null default 'pending',
  commission_rate numeric(5,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert on public.affiliates to authenticated;
grant all on public.affiliates to service_role;
alter table public.affiliates enable row level security;
create policy "own affiliate read" on public.affiliates for select to authenticated using (auth.uid() = user_id);
create policy "own affiliate apply" on public.affiliates for insert to authenticated with check (auth.uid() = user_id and status = 'pending' and commission_rate = 0);
create policy "admins manage affiliates" on public.affiliates for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create trigger affiliates_updated_at before update on public.affiliates for each row execute function public.update_updated_at_column();

create table public.affiliate_clicks (
  id uuid primary key default gen_random_uuid(),
  affiliate_id uuid not null references public.affiliates(id) on delete cascade,
  landing_path text,
  referrer text,
  created_at timestamptz not null default now()
);
grant select on public.affiliate_clicks to authenticated;
grant all on public.affiliate_clicks to service_role;
alter table public.affiliate_clicks enable row level security;
create policy "own clicks read" on public.affiliate_clicks for select to authenticated
  using (exists (select 1 from public.affiliates a where a.id = affiliate_id and a.user_id = auth.uid()));
create policy "admins manage clicks" on public.affiliate_clicks for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.affiliate_commissions (
  id uuid primary key default gen_random_uuid(),
  affiliate_id uuid not null references public.affiliates(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  amount numeric(12,2) not null default 0,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.affiliate_commissions to authenticated;
grant all on public.affiliate_commissions to service_role;
alter table public.affiliate_commissions enable row level security;
create policy "own commissions read" on public.affiliate_commissions for select to authenticated
  using (exists (select 1 from public.affiliates a where a.id = affiliate_id and a.user_id = auth.uid()));
create policy "admins manage commissions" on public.affiliate_commissions for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create trigger affiliate_commissions_updated_at before update on public.affiliate_commissions for each row execute function public.update_updated_at_column();

-- ============ seed real category structure (names only, no fake products) ============
insert into public.categories (slug, name, description, icon, sort_order) values
  ('smartphones','Smartphones','New and pre-owned devices','smartphone',1),
  ('chargers-cables','Chargers & Cables','Fast charging and durable cables','cable',2),
  ('cases','Phone Cases','Protection with style','shield',3),
  ('screen-protectors','Screen Protectors','Tempered glass and film','sparkles',4),
  ('earbuds','Earbuds & Headphones','Wireless audio','headphones',5),
  ('power-banks','Power Banks','Portable power','battery-charging',6),
  ('smartwatches','Smartwatches','Wearable technology','watch',7),
  ('accessories','Other Accessories','Everyday essentials','package',8);
