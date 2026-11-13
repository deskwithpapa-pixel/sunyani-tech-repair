update storage.buckets
set public = false
where id = 'request-attachments';

drop policy if exists "Request attachments public read" on storage.objects;
