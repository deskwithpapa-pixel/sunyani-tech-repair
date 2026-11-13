# cleanup-upload-sessions

Server-side cleanup for expired, unconsumed `request-attachments` upload
sessions. It replaces the earlier SQL helper that deleted rows from
`storage.objects` directly.

## What it does

1. Calls `public.get_expired_upload_sessions(_limit)` (service-role only). That
   RPC returns sessions where:
   - `consumed_at is null`, and
   - `expires_at < now() - interval '5 minutes'`, and
   - none of the session's objects are referenced by `repair_requests`,
     `trade_in_requests` or `sell_requests`.
2. Lists the session folder through the Storage API
   (`storage.from('request-attachments').list`), in pages of 100 objects.
3. Deletes the objects through the Storage API
   (`storage.from('request-attachments').remove`).
4. Calls `public.finalize_upload_session_cleanup(_token)`, which deletes the
   session row only when it is still unconsumed and no objects remain.

If listing or removal fails the session row is kept, so the next run retries
it. Repeated runs are idempotent: an already-cleaned session returns `false`
from `finalize_upload_session_cleanup`.

## Authentication

The function performs its own check. Send the service-role key as a bearer
token:

```
POST /functions/v1/cleanup-upload-sessions
Authorization: Bearer <service-role key>
```

`verify_jwt` is disabled for this function because newer Supabase secret keys
(`sb_secret_...`) are not JWTs.

## Server-side environment variables

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Project URL (injected automatically by Supabase). |
| `SUPABASE_SECRET_KEYS` | JSON map of secret keys; `default` is used when present. |
| `SUPABASE_SECRET_KEY` | Single secret key fallback. |
| `SUPABASE_SERVICE_ROLE_KEY` | Legacy service-role JWT fallback. |

These are server-side only. Never expose them to the browser.

## Scheduling prerequisites (manual)

The migration `20261109120002_upload_session_hardening.sql` schedules the job
only when every prerequisite is present. Otherwise it raises a `NOTICE` and
does nothing. To enable it:

1. Enable the extensions (Dashboard → Database → Extensions, or SQL):

   ```sql
   create extension if not exists pg_cron;
   create extension if not exists pg_net;
   ```

2. Create the Vault secrets referenced by the cron command:

   ```sql
   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
   select vault.create_secret('<service-role key>', 'service_role_key');
   ```

   Do not commit these values to the repository.

3. Re-run the scheduling block (or apply the migration) so the job is created:

   ```sql
   select cron.unschedule('cleanup-upload-sessions')
   where exists (select 1 from cron.job where jobname = 'cleanup-upload-sessions');

   select cron.schedule(
     'cleanup-upload-sessions',
     '*/30 * * * *',
     $cron$
       select net.http_post(
         url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
           || '/functions/v1/cleanup-upload-sessions',
         headers := jsonb_build_object(
           'Content-Type', 'application/json',
           'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')
         ),
         body := '{}'::jsonb,
         timeout_milliseconds := 30000
       );
     $cron$
   );
   ```

4. Deploy the function before enabling the schedule:

   ```bash
   supabase functions deploy cleanup-upload-sessions
   ```

Verify a run with:

```sql
select status_code, content from net._http_response order by created desc limit 5;
```

## Limits

- 20 sessions per batch, up to 3 batches per invocation.
- 100 objects per Storage list page, 500 objects per session per run.
- Any session larger than that is cleaned across successive runs.
