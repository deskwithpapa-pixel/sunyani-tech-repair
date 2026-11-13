-- Repair request-upload counters after confirmed photo deletions.
--
-- Covers:
--   1. Normal deletion finalization.
--   2. Deletion-claim reconciliation.
--   3. Existing unconsumed sessions with previously incorrect counters.
--
-- Does not delete Storage objects or modify consumed sessions.

create or replace function private.sync_upload_count_after_deletion()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, private, storage, pg_temp
as $$
declare
  _consumed_at timestamptz;
  _remaining integer;
begin
  select s.consumed_at
  into _consumed_at
  from private.request_upload_sessions s
  where s.token = new.token
  for update;

  if not found or _consumed_at is not null then
    return new;
  end if;

  select count(*)::integer
  into _remaining
  from storage.objects o
  where o.bucket_id = 'request-attachments'
    and o.name like new.token::text || '/%';

  update private.request_upload_sessions
  set uploaded_count = _remaining
  where token = new.token
    and consumed_at is null;

  return new;
end;
$$;

revoke all on function private.sync_upload_count_after_deletion()
  from public, anon, authenticated, service_role;

drop trigger if exists sync_upload_count_after_deletion
  on private.request_upload_deletion_claims;

create trigger sync_upload_count_after_deletion
after update of finalized_at, object_exists
on private.request_upload_deletion_claims
for each row
when (
  old.finalized_at is null
  and new.finalized_at is not null
  and new.object_exists = false
)
execute function private.sync_upload_count_after_deletion();

-- Repair existing unconsumed sessions.
do $$
declare
  _session record;
  _remaining integer;
begin
  for _session in
    select s.token
    from private.request_upload_sessions s
    where s.consumed_at is null
    order by s.token
    for update
  loop
    select count(*)::integer
    into _remaining
    from storage.objects o
    where o.bucket_id = 'request-attachments'
      and o.name like _session.token::text || '/%';

    update private.request_upload_sessions
    set uploaded_count = _remaining
    where token = _session.token
      and consumed_at is null;
  end loop;
end;
$$;

notify pgrst, 'reload schema';