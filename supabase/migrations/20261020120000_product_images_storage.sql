-- Migration: Setup product images storage bucket and policies
-- Path: supabase/migrations/20261020120000_product_images_storage.sql

-- 1. Create the products bucket
insert into storage.buckets (id, name, public)
select 'products', 'products', true
where not exists (select 1 from storage.buckets where id = 'products');

-- 2. Public Read Access
drop policy if exists "Public Read Access" on storage.objects;
create policy "Public Read Access"
on storage.objects for select
using ( bucket_id = 'products' );

-- 3. Admin Manage Access (Insert/Update/Delete)
-- We use public.has_permission(auth.uid(), 'manage_products') to check for admin/staff rights.
drop policy if exists "Admins Manage Products Images" on storage.objects;
create policy "Admins Manage Products Images"
on storage.objects for all
to authenticated
using (
  bucket_id = 'products' 
  and (select public.has_permission(auth.uid(), 'manage_products'))
)
with check (
  bucket_id = 'products' 
  and (select public.has_permission(auth.uid(), 'manage_products'))
);
