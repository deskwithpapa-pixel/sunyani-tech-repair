-- Bring the live schema in line with src/integrations/supabase/types.ts and the app code.
-- Without these columns, request forms fail whenever a customer attaches a photo, and
-- the "was" price used by Deals/ProductCard is always undefined.

alter table public.products
  add column if not exists compare_at_price numeric(12,2)
    check (compare_at_price is null or compare_at_price >= 0);

alter table public.repair_requests
  add column if not exists image_urls text[];

alter table public.trade_in_requests
  add column if not exists image_urls text[];

alter table public.sell_requests
  add column if not exists image_urls text[];

-- Customer photos are uploaded before the request row exists, so anonymous uploads
-- must be allowed into a dedicated bucket. Public reads match the URLs returned by
-- RequestImageUpload; object names are random and unguessable.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'request-attachments',
  'request-attachments',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Request attachments public read" on storage.objects;
create policy "Request attachments public read"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'request-attachments');

drop policy if exists "Anyone can upload request photos" on storage.objects;
create policy "Anyone can upload request photos"
on storage.objects for insert
to anon, authenticated
with check (bucket_id = 'request-attachments');

drop policy if exists "Staff manage request photos" on storage.objects;
create policy "Staff manage request photos"
on storage.objects for all
to authenticated
using (
  bucket_id = 'request-attachments'
  and (select public.has_permission(auth.uid(), 'manage_repairs'))
)
with check (
  bucket_id = 'request-attachments'
  and (select public.has_permission(auth.uid(), 'manage_repairs'))
);
