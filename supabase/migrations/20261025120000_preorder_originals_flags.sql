alter table public.products
  add column if not exists is_preorder boolean not null default false,
  add column if not exists is_original boolean not null default false;

create index if not exists products_is_preorder_idx
  on public.products (is_preorder)
  where is_preorder;

create index if not exists products_is_original_idx
  on public.products (is_original)
  where is_original;

insert into public.categories (slug, name, description, icon, sort_order)
values
  ('home-appliances', 'Home Appliances', 'Smart home appliances and time-saving devices', 'house', 80),
  ('office-equipment', 'Office Equipment', 'Printers, scanners, monitors and office essentials', 'briefcase-business', 81),
  ('smartwatches-wearables', 'Smartwatches & Wearables', 'Smartwatches, fitness trackers and wearable audio', 'watch', 82),
  ('computing-workstation', 'Computing & Workstation', 'Laptops, desktops and creator workstations', 'laptop', 83)
on conflict (slug) do nothing;
