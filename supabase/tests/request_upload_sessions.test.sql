-- Upload session security suite.
--
-- Covers: session creation, upload gating, the five-object limit, customer
-- deletion, authenticated ownership, staff read-only access, submission
-- validation, server-side cleanup and per-client rate limiting.
--
-- Session creation is service-role only in production. pgTAP runs as the
-- database owner, so it can call the RPC directly with explicit client
-- addresses to exercise the limiter.
--
-- Run against a disposable local database: `supabase test db`.
--
-- Direct SQL deletion from storage.objects is intentionally rejected by
-- storage.protect_delete(). Storage API deletion and signed-URL reads are
-- covered by the separate integration test:
-- supabase/tests/request_upload_sessions.storage-api.mjs.
begin;

select plan(88);

-- ---------------------------------------------------------------------------
-- A. Anonymous guests
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims', '{"role":"anon"}', true);
reset role;

select set_config(
  'test.guest_token',
  public.create_request_upload_session('203.0.113.1'::inet, null, repeat('a', 64))::text,
  true
);
set local role anon;

select lives_ok(
  'insert into storage.objects (bucket_id, name) values (''request-attachments'', ''' || current_setting('test.guest_token') || '/guest-photo.jpg'')',
  'guest can upload with a valid upload session'
);

select lives_ok(
  'select * from public.submit_repair_request(''Guest'', ''0200000000'', null, ''Samsung'', ''S21'', ''Screen'', null, null, array[''' || current_setting('test.guest_token') || '/guest-photo.jpg''])',
  'guest can submit a repair request with a session-backed image'
);

select throws_ok(
  'insert into storage.objects (bucket_id, name) values (''request-attachments'', ''00000000-0000-0000-0000-000000000000/no-session.jpg'')',
  '42501'::char(5),
  null,
  'guest cannot upload without a valid upload session'
);

select throws_ok(
  'select * from private.request_upload_sessions',
  '42501'::char(5),
  null,
  'anon cannot read private upload sessions'
);

select throws_ok(
  'insert into private.upload_session_attempts (bucket_key) values (''ip:test'')',
  '42501'::char(5),
  null,
  'anon cannot write the rate limit ledger'
);

select throws_ok(
  'select * from private.upload_session_attempts',
  '42501'::char(5),
  null,
  'anon cannot read the rate limit ledger'
);

reset role;
select set_config(
  'test.expired_token',
  public.create_request_upload_session('203.0.113.2'::inet, null, repeat('a', 64))::text,
  true
);
update private.request_upload_sessions
set created_at = now() - interval '2 hours',
    expires_at = now() - interval '1 minute'
where token = current_setting('test.expired_token')::uuid;
set local role anon;

select throws_ok(
  'insert into storage.objects (bucket_id, name) values (''request-attachments'', ''' || current_setting('test.expired_token') || '/expired.jpg'')',
  '42501'::char(5),
  null,
  'expired upload sessions are rejected'
);

select throws_ok(
  'select * from public.submit_repair_request(''Expired'', ''0200000012'', null, ''Samsung'', ''S22'', ''Battery'', null, null, array[''' || current_setting('test.expired_token') || '/expired.jpg''])',
  'P0001'::char(5),
  'Upload session has expired',
  'expired upload sessions cannot be submitted'
);

select throws_ok(
  'select * from public.submit_repair_request(''Missing'', ''0200000013'', null, ''Samsung'', ''S22'', ''Battery'', null, null, array[''00000000-0000-0000-0000-000000000000/missing.jpg''])',
  'P0001'::char(5),
  'Upload session is invalid',
  'missing upload sessions cannot be submitted'
);

reset role;
select set_config(
  'test.consumed_token',
  public.create_request_upload_session('203.0.113.3'::inet, null, repeat('a', 64))::text,
  true
);
set local role anon;
insert into storage.objects (bucket_id, name)
values ('request-attachments', current_setting('test.consumed_token') || '/first.jpg');
select * from public.submit_repair_request('Consumed', '0200000003', null, 'Samsung', 'S22', 'Battery', null, null, array[current_setting('test.consumed_token') || '/first.jpg']);

select throws_ok(
  'insert into storage.objects (bucket_id, name) values (''request-attachments'', ''' || current_setting('test.consumed_token') || '/second.jpg'')',
  '42501'::char(5),
  null,
  'consumed upload sessions cannot upload again'
);

select throws_ok(
  'select * from public.submit_repair_request(''Consumed again'', ''0200000004'', null, ''Samsung'', ''S22'', ''Battery'', null, null, array[''' || current_setting('test.consumed_token') || '/first.jpg''])',
  'P0001'::char(5),
  'Upload session has already been used',
  'consumed upload sessions cannot be submitted again'
);

reset role;
select is(
  (select count(*) from private.request_upload_sessions where token = current_setting('test.consumed_token')::uuid),
  1::bigint,
  'submitted sessions are kept for cleanup, not deleted on submit'
);

-- ---------------------------------------------------------------------------
-- B. Five-object limit and slot release
-- ---------------------------------------------------------------------------

reset role;
select set_config(
  'test.limit_token',
  public.create_request_upload_session('203.0.113.4'::inet, null, repeat('a', 64))::text,
  true
);
set local role anon;

select lives_ok(
  format(
    'insert into storage.objects (bucket_id, name) select ''request-attachments'', %L || ''/limit-'' || i || ''.jpg'' from generate_series(1, 5) i',
    current_setting('test.limit_token')
  ),
  'a session can hold five objects'
);

select throws_ok(
  format(
    'insert into storage.objects (bucket_id, name) values (''request-attachments'', %L || ''/limit-6.jpg'')',
    current_setting('test.limit_token')
  ),
  '42501'::char(5),
  null,
  'a session cannot hold a sixth object'
);

reset role;
select is(
  (select uploaded_count from private.request_upload_sessions where token = current_setting('test.limit_token')::uuid),
  5,
  'the rejected sixth upload did not consume a slot'
);

reset role;
select is(
  (select count(*) from pg_policies
   where schemaname = 'storage'
     and tablename = 'objects'
     and policyname = 'Users can delete their own upload session photos'
     and cmd = 'DELETE'
     and qual like '%can_access_request_upload_object%'),
  0::bigint,
  'no customer-facing delete policy remains on storage objects'
);

set local role anon;
select lives_ok(
  format(
    'select public.release_request_upload_slot(%L)',
    current_setting('test.limit_token') || '/limit-1.jpg'
  ),
  'releasing an existing photo does not error'
);

reset role;
select is(
  (select uploaded_count from private.request_upload_sessions where token = current_setting('test.limit_token')::uuid),
  5,
  'releasing without deleting anything keeps the counter at five'
);

select is(
  (select uploaded_count from private.request_upload_sessions where token = current_setting('test.limit_token')::uuid),
  (select count(*)::integer from storage.objects where bucket_id = 'request-attachments' and name like current_setting('test.limit_token') || '/%'),
  'the counter matches the stored object count after a no-op release'
);

reset role;
select is(
  (select count(*) from pg_policies
   where schemaname = 'storage'
     and tablename = 'objects'
     and policyname = 'Users can read their own upload session photos'
     and cmd = 'SELECT'
     and qual like '%can_access_request_upload_object%'),
  1::bigint,
  'the read policy required by Storage API DELETE RETURNING exists'
);

set local role anon;

select lives_ok(
  format(
    'select public.release_request_upload_slot(%L)',
    current_setting('test.limit_token') || '/limit-2.jpg'
  ),
  'releasing without deleting anything does not error'
);

reset role;
select is(
  (select uploaded_count from private.request_upload_sessions where token = current_setting('test.limit_token')::uuid),
  5,
  'releasing without deleting anything cannot inflate the allowance'
);

set local role anon;
select throws_ok(
  format(
    'insert into storage.objects (bucket_id, name) values (''request-attachments'', %L || ''/limit-7.jpg'')',
    current_setting('test.limit_token')
  ),
  '42501'::char(5),
  null,
  'a session still cannot hold a sixth object after a no-op release'
);

-- ---------------------------------------------------------------------------
-- C. Authenticated ownership
-- ---------------------------------------------------------------------------

reset role;

insert into auth.users (
  id, aud, role, email, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'authenticated',
    'authenticated',
    'upload-test-1@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'authenticated',
    'authenticated',
    'upload-test-2@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  )
on conflict (id) do nothing;

select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);
set local role authenticated;

select throws_ok(
  'select * from private.request_upload_sessions',
  '42501'::char(5),
  null,
  'authenticated users cannot read private upload sessions'
);

reset role;
select set_config(
  'test.user1_token',
  public.create_request_upload_session(
    '203.0.113.5'::inet,
    '11111111-1111-1111-1111-111111111111'::uuid,
    repeat('a', 64)
  )::text,
  true
);
set local role authenticated;

select lives_ok(
  format(
    'insert into storage.objects (bucket_id, name) values (''request-attachments'', %L || ''/user-one.jpg'')',
    current_setting('test.user1_token')
  ),
  'authenticated user can upload with their own session'
);

select lives_ok(
  format(
    'select * from public.submit_trade_in_request(''User One'', ''0200000005'', null, ''Apple'', ''iPhone 13'', ''128GB'', ''Good'', null, null, array[%L || ''/user-one.jpg''])',
    current_setting('test.user1_token')
  ),
  'authenticated user can submit a trade-in with a session-backed image'
);

reset role;
select set_config(
  'test.user1_other_token',
  public.create_request_upload_session(
    '203.0.113.6'::inet,
    '11111111-1111-1111-1111-111111111111'::uuid,
    repeat('a', 64)
  )::text,
  true
);
set local role authenticated;
select lives_ok(
  format(
    'insert into storage.objects (bucket_id, name) values (''request-attachments'', %L || ''/other.jpg'')',
    current_setting('test.user1_other_token')
  ),
  'user one can start a second unconsumed session'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',
  true
);
set local role authenticated;

select throws_ok(
  format(
    'insert into storage.objects (bucket_id, name) values (''request-attachments'', %L || ''/blocked.jpg'')',
    current_setting('test.user1_other_token')
  ),
  '42501'::char(5),
  null,
  'a user cannot upload with another user upload session'
);

select throws_ok(
  format(
    'select * from public.submit_repair_request(''User Two'', ''0200000006'', null, ''Apple'', ''iPhone 13'', ''Screen'', null, null, array[%L || ''/other.jpg''])',
    current_setting('test.user1_other_token')
  ),
  'P0001'::char(5),
  'Upload session does not belong to this user',
  'a user cannot submit another user upload session image'
);

select is(
  public.can_access_request_upload_object(
    'request-attachments',
    current_setting('test.user1_other_token') || '/other.jpg'
  ),
  false,
  'another user cannot access the object for deletion'
);

reset role;
select is(
  (select count(*) from storage.objects where bucket_id = 'request-attachments' and name = current_setting('test.user1_other_token') || '/other.jpg'),
  1::bigint,
  'the other user object remains in storage'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);
set local role authenticated;

select is(
  (select count(*) from storage.objects where bucket_id = 'request-attachments' and name = current_setting('test.user1_other_token') || '/other.jpg'),
  1::bigint,
  'a customer can see their own unconsumed photo'
);

select is(
  public.can_access_request_upload_object(
    'request-attachments',
    current_setting('test.user1_other_token') || '/other.jpg'
  ),
  true,
  'the owner can access their own unconsumed object for deletion'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',
  true
);
set local role authenticated;

select lives_ok(
  format(
    'select public.release_request_upload_slot(%L)',
    current_setting('test.user1_other_token') || '/other.jpg'
  ),
  'another user releasing a slot is a no-op'
);

reset role;
select is(
  (select uploaded_count from private.request_upload_sessions where token = current_setting('test.user1_other_token')::uuid),
  1,
  'another user cannot change the session counter'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);
set local role authenticated;

select is(
  public.can_access_request_upload_object(
    'request-attachments',
    current_setting('test.user1_token') || '/user-one.jpg'
  ),
  false,
  'a consumed session cannot access submitted photos for deletion'
);

reset role;
select is(
  (select count(*) from storage.objects where bucket_id = 'request-attachments' and name = current_setting('test.user1_token') || '/user-one.jpg'),
  1::bigint,
  'submitted photos stay attached to the request'
);

-- ---------------------------------------------------------------------------
-- D. Staff access is read-only
-- ---------------------------------------------------------------------------

insert into auth.users (
  id, aud, role, email, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values (
  '33333333-3333-3333-3333-333333333333',
  'authenticated',
  'authenticated',
  'upload-test-staff@example.com',
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
)
on conflict (id) do nothing;

insert into public.user_roles (user_id, role)
values ('33333333-3333-3333-3333-333333333333', 'staff')
on conflict (user_id, role) do nothing;

select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}',
  true
);
set local role authenticated;

select is(
  (select count(*) from storage.objects where bucket_id = 'request-attachments' and name = current_setting('test.user1_token') || '/user-one.jpg'),
  1::bigint,
  'staff can read request photos'
);

select throws_ok(
  format(
    'insert into storage.objects (bucket_id, name) values (''request-attachments'', %L || ''/staff-upload.jpg'')',
    current_setting('test.user1_token')
  ),
  '42501'::char(5),
  null,
  'staff cannot upload into the request attachments bucket'
);

select is(
  public.can_access_request_upload_object(
    'request-attachments',
    current_setting('test.user1_token') || '/user-one.jpg'
  ),
  false,
  'staff cannot access customer photos for deletion'
);

select is(
  (select count(*) from storage.objects where bucket_id = 'request-attachments' and name = current_setting('test.user1_token') || '/user-one.jpg'),
  1::bigint,
  'staff cannot delete request photos'
);

reset role;

select is(
  (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Staff read request photos'),
  1::bigint,
  'staff read policy exists'
);

select is(
  (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Staff manage request photos'),
  0::bigint,
  'the broad staff management policy is gone'
);

select is(
  (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'Staff%' and cmd <> 'SELECT'),
  0::bigint,
  'no staff write policy remains on storage objects'
);

-- ---------------------------------------------------------------------------
-- E. Submission validation
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims', '{"role":"anon"}', true);
reset role;

select set_config(
  'test.mixed_token_a',
  public.create_request_upload_session('203.0.113.7'::inet, null, repeat('a', 64))::text,
  true
);
select set_config(
  'test.mixed_token_b',
  public.create_request_upload_session('203.0.113.8'::inet, null, repeat('a', 64))::text,
  true
);
set local role anon;
insert into storage.objects (bucket_id, name)
values
  ('request-attachments', current_setting('test.mixed_token_a') || '/a.jpg'),
  ('request-attachments', current_setting('test.mixed_token_b') || '/b.jpg');

select throws_ok(
  'select * from public.submit_repair_request(''Mixed'', ''0200000007'', null, ''Nokia'', ''3310'', ''Battery'', null, null, array[''' || current_setting('test.mixed_token_a') || '/a.jpg'', ''' || current_setting('test.mixed_token_b') || '/b.jpg''])',
  'P0001'::char(5),
  'All images must belong to the same upload session',
  'a request cannot attach images from different upload sessions'
);

select throws_ok(
  'select * from public.submit_repair_request(''External'', ''0200000008'', null, ''Nokia'', ''3310'', ''Battery'', null, null, array[''https://example.com/photo.jpg''])',
  'P0001'::char(5),
  'Each image reference must be a valid request attachment object path',
  'external image URLs are rejected'
);

select throws_ok(
  'select * from public.submit_repair_request(''Traversal'', ''0200000009'', null, ''Nokia'', ''3310'', ''Battery'', null, null, array[''' || current_setting('test.mixed_token_a') || '/../secret.jpg''])',
  'P0001'::char(5),
  'Each image reference must be a valid request attachment object path',
  'invalid object paths are rejected'
);

select lives_ok(
  'select * from public.submit_repair_request(''No Photo'', ''0200000010'', null, ''Nokia'', ''3310'', ''Battery'', null, null, null)',
  'requests without photos still work'
);

select lives_ok(
  'select * from public.submit_sell_request(''Empty Photos'', ''0200000011'', null, ''Nokia'', ''3310'', null, ''Good'', null, null, array[]::text[])',
  'requests with an empty image array still work'
);

reset role;
select set_config(
  'test.empty_session_token',
  public.create_request_upload_session('203.0.113.9'::inet, null, repeat('a', 64))::text,
  true
);
set local role anon;

select throws_ok(
  'select * from public.submit_repair_request(''Missing Photo'', ''0200000014'', null, ''Nokia'', ''3310'', ''Battery'', null, null, array[''' || current_setting('test.empty_session_token') || '/missing.jpg''])',
  'P0001'::char(5),
  'Each image reference must point to an uploaded request attachment',
  'images must exist in storage before submission'
);

-- ---------------------------------------------------------------------------
-- F. Server-side cleanup
-- ---------------------------------------------------------------------------

select throws_ok(
  'select * from public.get_expired_upload_sessions()',
  '42501'::char(5),
  null,
  'anon cannot list expired upload sessions'
);

select throws_ok(
  'select public.finalize_upload_session_cleanup(''aaaaaaaa-0000-0000-0000-000000000001'')',
  '42501'::char(5),
  null,
  'anon cannot finalize upload session cleanup'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);
set local role authenticated;

select throws_ok(
  'select * from public.get_expired_upload_sessions()',
  '42501'::char(5),
  null,
  'authenticated users cannot list expired upload sessions'
);

select throws_ok(
  'select public.finalize_upload_session_cleanup(''aaaaaaaa-0000-0000-0000-000000000001'')',
  '42501'::char(5),
  null,
  'authenticated users cannot finalize upload session cleanup'
);

reset role;

-- Fixture sessions start unexpired so the quota trigger accepts the object
-- inserts below, then the whole batch is expired afterwards (the trigger
-- enforces expiry for every role, including postgres, which bypasses the
-- row level security policy).
insert into private.request_upload_sessions (token, user_id, created_at, expires_at, uploaded_count)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', null, now() - interval '2 hours', now() + interval '10 minutes', 0),
  ('aaaaaaaa-0000-0000-0000-000000000002', null, now() - interval '2 hours', now() + interval '10 minutes', 0),
  ('aaaaaaaa-0000-0000-0000-000000000003', null, now() - interval '2 hours', now() + interval '10 minutes', 0),
  ('aaaaaaaa-0000-0000-0000-000000000004', null, now() - interval '2 hours', now() + interval '10 minutes', 0);

update private.request_upload_sessions
set consumed_at = now()
where token = 'aaaaaaaa-0000-0000-0000-000000000004';

insert into storage.objects (bucket_id, name)
values
  ('request-attachments', 'aaaaaaaa-0000-0000-0000-000000000002/photo.jpg'),
  ('request-attachments', 'aaaaaaaa-0000-0000-0000-000000000003/photo.jpg');

update private.request_upload_sessions
set expires_at = now() - interval '10 minutes'
where token::text like 'aaaaaaaa-0000-0000-0000-00000000000%';

insert into public.repair_requests (customer_name, phone, device_brand, issue, image_urls)
values (
  'Cleanup Ref',
  '0200000099',
  'Nokia',
  'Battery',
  array['aaaaaaaa-0000-0000-0000-000000000003/photo.jpg']
);

select is(
  (select count(*) from public.get_expired_upload_sessions(100) g where g.token = 'aaaaaaaa-0000-0000-0000-000000000001'),
  1::bigint,
  'an empty expired session is a cleanup candidate'
);

-- Session 002 owns an object that is not referenced by any submitted request.
-- It must remain a cleanup candidate so the Edge Function can remove the
-- orphaned object and then finalize the session. Session 003 below owns an
-- object referenced by a submitted repair request and must not be returned.
select is(
  (select count(*) from public.get_expired_upload_sessions(100) g where g.token = 'aaaaaaaa-0000-0000-0000-000000000002'),
  1::bigint,
  'a session with only unreferenced objects is a cleanup candidate'
);

select is(
  (select count(*) from public.get_expired_upload_sessions(100) g where g.token = 'aaaaaaaa-0000-0000-0000-000000000003'),
  0::bigint,
  'a session referenced by a submitted request is not a cleanup candidate'
);

select is(
  (select count(*) from public.get_expired_upload_sessions(100) g where g.token = 'aaaaaaaa-0000-0000-0000-000000000004'),
  0::bigint,
  'a consumed session is not a cleanup candidate'
);

select is(
  public.finalize_upload_session_cleanup('aaaaaaaa-0000-0000-0000-000000000001'),
  true,
  'finalize deletes an empty expired session'
);

select is(
  public.finalize_upload_session_cleanup('aaaaaaaa-0000-0000-0000-000000000001'),
  false,
  'finalize is safe to retry'
);

select is(
  public.finalize_upload_session_cleanup('aaaaaaaa-0000-0000-0000-000000000002'),
  false,
  'finalize refuses a session that still owns objects'
);

select is(
  (select count(*) from private.request_upload_sessions where token = 'aaaaaaaa-0000-0000-0000-000000000001'),
  0::bigint,
  'the finalized session row is removed'
);

-- ---------------------------------------------------------------------------
-- G. Rate limiting (per trusted client IP only)
-- ---------------------------------------------------------------------------

-- Clients cannot choose the rate-limit key: the RPC is service-role only.
set local role anon;
select throws_ok(
  'select public.create_request_upload_session(''203.0.113.99''::inet, null, repeat(''a'', 64))',
  '42501'::char(5),
  null,
  'anon cannot create sessions directly'
);
reset role;
set local role authenticated;
select throws_ok(
  'select public.create_request_upload_session(''203.0.113.99''::inet, null, repeat(''a'', 64))',
  '42501'::char(5),
  null,
  'authenticated users cannot create sessions directly'
);
reset role;

select is(
  has_function_privilege('service_role', 'public.create_request_upload_session(inet,uuid,text)', 'EXECUTE'),
  true,
  'only the server-side role may create sessions'
);

select throws_ok(
  'select public.create_request_upload_session(null::inet, null, repeat(''a'', 64))',
  '22023'::char(5),
  'A trusted client address is required to create an upload session',
  'session creation fails closed without a trusted address'
);

truncate private.upload_session_attempts;

select set_config(
  'test.session_count_before',
  (select count(*)::text from private.request_upload_sessions),
  true
);

select lives_ok(
  $test$
  do $body$
  declare
    i integer;
  begin
    for i in 1..10 loop
      perform public.create_request_upload_session('203.0.113.10'::inet, null, repeat('a', 64));
    end loop;
  end
  $body$;
  $test$,
  'ten sessions are allowed in one minute per client IP'
);

select is(
  (select count(*) from private.request_upload_sessions),
  current_setting('test.session_count_before')::bigint + 10,
  'exactly ten sessions were created'
);

select throws_ok(
  'select public.create_request_upload_session(''203.0.113.10''::inet, null, repeat(''a'', 64))',
  'P0001'::char(5),
  'Too many upload sessions. Please wait a minute and try again.',
  'the eleventh session in one minute is denied'
);

select is(
  (select count(*) from private.request_upload_sessions),
  current_setting('test.session_count_before')::bigint + 10,
  'a denied caller never receives a session token'
);

select throws_ok(
  'select public.create_request_upload_session(''203.0.113.10''::inet, ''11111111-1111-1111-1111-111111111111''::uuid, repeat(''a'', 64))',
  'P0001'::char(5),
  'Too many upload sessions. Please wait a minute and try again.',
  'signing in does not reset the per-IP limit'
);

select lives_ok(
  'select public.create_request_upload_session(''198.51.100.20''::inet, null, repeat(''a'', 64))',
  'a different client IP is not blocked'
);

truncate private.upload_session_attempts;

insert into private.upload_session_attempts (bucket_key, attempted_at)
select 'seed:' || i, now()
from generate_series(1, 300) i;

select throws_ok(
  'select public.create_request_upload_session(''192.0.2.30''::inet, null, repeat(''a'', 64))',
  'P0001'::char(5),
  'Too many upload sessions. Please wait a minute and try again.',
  'the global ceiling applies across client IPs'
);

truncate private.upload_session_attempts;

insert into private.upload_session_attempts (bucket_key, attempted_at)
values ('ip:' || md5(host('198.51.100.44'::inet)), now() - interval '15 minutes');

select lives_ok(
  'select public.create_request_upload_session(''198.51.100.44''::inet, null, repeat(''a'', 64))',
  'stale rate limit attempts are pruned'
);

truncate private.upload_session_attempts;

-- ---------------------------------------------------------------------------
-- H. Structural invariants
-- ---------------------------------------------------------------------------

select is(
  (select public from storage.buckets where id = 'request-attachments'),
  false,
  'request-attachments bucket remains private'
);

select is(
  (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Request attachments public read'),
  0::bigint,
  'no public read policy exists for request attachments'
);

select is(
  (select to_regclass('private.upload_rate_limits')::text),
  null::text,
  'the unused upload_rate_limits table is gone'
);

select is(
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'private' and p.proname = 'cleanup_expired_upload_sessions'),
  0::bigint,
  'the unsafe direct-delete cleanup function is gone'
);

select is(
  has_function_privilege('anon', 'public.release_request_upload_slot(text)', 'EXECUTE'),
  true,
  'customers can release upload slots'
);

select is(
  has_function_privilege('service_role', 'public.create_request_upload_session(inet,uuid,text)', 'EXECUTE'),
  true,
  'only the server-side role may create deletion-backed upload sessions'
);

select is(
  has_function_privilege('anon', 'public.create_request_upload_session(inet,uuid,text)', 'EXECUTE'),
  false,
  'anonymous users cannot create deletion-backed upload sessions'
);

select is(
  has_function_privilege('service_role', 'public.get_request_upload_deletion_session(uuid)', 'EXECUTE'),
  true,
  'only the server-side role may resolve upload deletion sessions'
);

select is(
  has_function_privilege('anon', 'public.get_request_upload_deletion_session(uuid)', 'EXECUTE'),
  false,
  'anonymous users cannot resolve upload deletion sessions'
);

select is(
  (to_regprocedure('public.create_request_upload_session()')::text),
  null::text,
  'the database-side zero-argument session creation RPC is gone'
);

select is(
  (to_regprocedure('public.create_request_upload_session(inet,uuid)')::text),
  null::text,
  'the database-side two-argument session creation RPC is gone'
);

select is(
  (select column_name from information_schema.columns
   where table_schema = 'private'
     and table_name = 'request_upload_sessions'
     and column_name = 'deletion_secret_hash'),
  'deletion_secret_hash',
  'session deletion secret hash column exists'
);

select is(
  (
    select s.deletion_secret_hash
    from private.request_upload_sessions s
    where s.token = current_setting('test.guest_token')::uuid
    limit 1
  ),
  null,
  'submitted sessions do not retain deletion secrets'
);

select is(
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'private' and p.proname = 'request_client_ip'),
  0::bigint,
  'the untrusted header parser is gone'
);

select * from finish();

rollback;
