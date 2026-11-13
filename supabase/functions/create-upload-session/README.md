# create-upload-session

Creates a short-lived upload session for a request-photo upload. The browser
calls this function instead of the database RPC directly, so the per-IP rate
limit is keyed on an address the client cannot choose.

## Trusted client address

The function reads the rate-limit address only from a single-value header:

- **Hosted Supabase:** `cf-connecting-ip`. Supabase-hosted projects are fronted
  by Cloudflare, which sets this header to the connecting client address and
  overwrites any client-supplied value. The function refuses to create a
  session when the header is missing, so a deployment that bypasses Cloudflare
  fails closed instead of silently sharing a bucket.
- **Local / loopback deployments:** when `SUPABASE_URL` points at `localhost`,
  `127.0.0.1`, `::1` or `kong`, the function falls back to `x-real-ip`, which
  the local Kong ingress sets.

`x-forwarded-for` is never used. In a normal proxy chain its first entry is
whatever the browser sent, so it is not a trustworthy rate-limit key. A header
containing a comma is rejected rather than parsed.

If neither trusted header is present, the function returns HTTP 503 and no
session is created. There is no user-id fallback and no shared
`anon:unknown` bucket.

The address is passed to `public.create_request_upload_session(inet, uuid)`,
which is executable by `service_role` only and rejects a null address.

## Authentication and ownership

`verify_jwt = true` makes the gateway reject requests without a valid project
JWT. The function then:

1. Treats a token with `role: "anon"` and no `sub` as an anonymous caller.
2. Verifies any token with a `sub` through the Auth API before using it.
3. Rejects `service_role` callers.

The verified user id (or `null` for a guest) is passed to the database function
as the session owner, so the later Storage uploads still compare
`auth.uid()` against `request_upload_sessions.user_id`.

The function generates a cryptographically random deletion secret for the
session, stores only its SHA-256 hash, and returns the plaintext secret once to
the browser alongside the upload token. The deletion secret is not stored in the
database, placed in an object path, used as an object name, or returned again.

## Environment

Uses the same variables as `cleanup-upload-sessions`:

- `SUPABASE_URL`
- `SUPABASE_SECRET_KEYS` (JSON with a `default` entry), `SUPABASE_SECRET_KEY`,
  or `SUPABASE_SERVICE_ROLE_KEY`

Service-role credentials stay in the function environment; the browser receives
the upload token and the one-time deletion secret.

## Deployment order

The store currently has no customers, so we are choosing a controlled maintenance
rollout instead of splitting the migration.

1. Configure the required Edge Function secrets.
2. Deploy create-upload-session while the existing frontend remains active.
3. Deploy and configure delete-request-photo.
4. Apply
   `supabase/migrations/20261111120000_upload_session_deletion_secret.sql`.
5. Verify the new database RPC and Edge Function connection.
6. Deploy the updated frontend to Cloudflare Pages.
7. Hard-refresh and test guest and authenticated photo uploads.
8. Test the same-IP 11th request rejection and missing-header fail-closed behavior.
9. Confirm the old zero-argument RPC is removed and no frontend code depends on it.

**Important:** Photo uploads may be temporarily unavailable between steps 3 and 5
because the old database RPC is dropped and the new frontend has not yet been
deployed. Plan this maintenance window during low-traffic periods.

Do not split the migration into separate steps for the database and frontend.

## Customer photo deletion

Customer photo removal is handled by the `delete-request-photo` Edge Function.

- Authenticated sessions verify the caller against Supabase Auth and require a
  matching `auth.uid()`.
- Guest sessions require the independent deletion secret returned with the
  upload session.
- The session is accepted only while unconsumed and unexpired.
- After the Storage API confirms removal, the function releases the upload slot.
