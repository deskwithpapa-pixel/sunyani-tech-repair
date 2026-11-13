// Real Storage API integration tests for request-attachments.
//
// Run only against a disposable local Supabase stack:
//
//   node supabase/tests/request_upload_sessions.storage-api.mjs
//
// Required local services:
//   - PostgreSQL (127.0.0.1:54322)
//   - Kong / API gateway (127.0.0.1:54321)
//   - Auth / GoTrue
//   - PostgREST
//   - Storage API
//   - Edge Runtime
//
// Required environment:
//   SUPABASE_URL
//   SUPABASE_ANON_KEY or SUPABASE_PUBLISHABLE_KEY
//   SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY
//   SUPABASE_DB_URL (optional; defaults to the local CLI database URL)
//
// This script does not start services, apply migrations, reset the database,
// or contact a hosted project. It refuses any non-loopback URL.
//
// Customer deletion is exercised through the delete-request-photo Edge
// Function. Storage API deletion and signed-URL reads are covered by this test.

import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";

const { Client } = pg;
const BUCKET = "request-attachments";
const RUN_ID = `${Date.now()}-${randomUUID().slice(0, 8)}`;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "") ?? "";
const anonKey =
  process.env.SUPABASE_ANON_KEY?.trim() ||
  process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
  "";
const serviceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.SUPABASE_SECRET_KEY?.trim() ||
  "";
const dbUrl =
  process.env.SUPABASE_DB_URL?.trim() ||
  "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

const missing = [
  ["SUPABASE_URL", supabaseUrl],
  ["SUPABASE_ANON_KEY or SUPABASE_PUBLISHABLE_KEY", anonKey],
  ["SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY", serviceKey],
].filter(([, value]) => !value).map(([name]) => name);

if (missing.length > 0) {
  console.error(`SKIP Storage API integration test: missing ${missing.join(", ")}.`);
  console.error(
    "Start the local Supabase services and export the local URL and keys first. No Storage API tests were executed.",
  );
  process.exit(0);
}

function assertLoopback(value, name) {
  let host;
  try {
    host = new URL(value).hostname.toLowerCase().replace(/^\[|\]$/g, "");
  } catch {
    console.error(`${name} is not a valid URL: ${value}`);
    process.exit(1);
  }
  if (!LOCAL_HOSTS.has(host)) {
    console.error(`${name} must point to a local Supabase instance; refusing ${value}.`);
    process.exit(1);
  }
}

assertLoopback(supabaseUrl, "SUPABASE_URL");
assertLoopback(dbUrl, "SUPABASE_DB_URL");

const admin = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const anon = createClient(supabaseUrl, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const results = [];
const createdUserIds = [];
const createdTokens = new Set();
const createdPaths = new Set();
let db = null;
let repairRequestPhone = null;

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`ok - ${name}`);
  } catch (error) {
    results.push({ name, ok: false, error });
    console.error(`not ok - ${name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function newClient() {
  return createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function createTestUser(label) {
  const email = `${RUN_ID}-${label}@example.com`;
  const password = `Test-${randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  assert.ifError(error);
  assert.ok(data.user?.id, "test user id");
  createdUserIds.push(data.user.id);

  const client = newClient();
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  assert.ifError(signInError);

  return { id: data.user.id, email, password, client };
}

async function sha256Hex(value) {
  return createHash("sha256").update(value).digest("hex");
}

function randomDeletionSecret() {
  return randomBytes(32).toString("base64url");
}

async function createSession(userId, clientIp) {
  const deletionSecret = randomDeletionSecret();
  const deletionSecretHash = await sha256Hex(deletionSecret);

  const { data, error } = await admin.rpc("create_request_upload_session", {
    _client_ip: clientIp,
    _user_id: userId,
    _deletion_secret_hash: deletionSecretHash,
  });
  assert.ifError(error);
  const token = data;
  createdTokens.add(token);
  return { token, deletionSecret };
}

async function upload(client, path) {
  createdPaths.add(path);
  const { error } = await client.storage.from(BUCKET).upload(
    path,
    new Blob(["storage-api-integration-test"], { type: "image/jpeg" }),
    { contentType: "image/jpeg", upsert: false },
  );
  assert.ifError(error);
}

async function objectExists(path) {
  const { data, error } = await admin.storage.from(BUCKET).download(path);
  return !error && data !== null;
}

async function removeObject(client, path, deletionSecret) {
  const body = { path };
  if (deletionSecret) body["deletion_secret"] = deletionSecret;
  return client.functions.invoke("delete-request-photo", { body });
}

async function assertRemovalSucceeded(client, path, label, deletionSecret) {
  const { data, error } = await removeObject(client, path, deletionSecret);
  assert.ifError(error);
  assert.equal(data?.deleted, true, `${label}: deletion function should report success`);
  assert.equal(await objectExists(path), false, `${label}: object should be gone`);
}

async function assertRemovalDenied(client, path, label, deletionSecret) {
  const { data, error } = await removeObject(client, path, deletionSecret);
  assert.ok(error || data?.deleted !== true, `${label}: Storage removal should be denied`);
  assert.equal(await objectExists(path), true, `${label}: object should remain`);
}

async function readSessionCount(token) {
  const { rows } = await db.query(
    "select uploaded_count from private.request_upload_sessions where token = $1",
    [token],
  );
  return rows[0]?.uploaded_count ?? null;
}

async function storedObjectCount(token) {
  const { rows } = await db.query(
    "select count(*)::int as c from storage.objects where bucket_id = $1 and name like $2",
    [BUCKET, `${token}/%`],
  );
  return rows[0].c;
}

async function uploadExpectingFailure(client, path) {
  createdPaths.add(path);
  const { error } = await client.storage
    .from(BUCKET)
    .upload(path, new Blob(["storage-api-integration-test"], { type: "image/jpeg" }), {
      contentType: "image/jpeg",
      upsert: false,
    });
  return error;
}

async function attemptUpload(client, path) {
  createdPaths.add(path);
  return client.storage
    .from(BUCKET)
    .upload(path, new Blob(["storage-api-integration-test"], { type: "image/jpeg" }), {
      contentType: "image/jpeg",
      upsert: false,
    });
}

async function setupSubmittedPhoto(user) {
  const { token } = await createSession(user.id, "198.51.100.20");
  const path = `${token}/submitted.jpg`;
  await upload(user.client, path);

  repairRequestPhone = `IT${Date.now().toString().slice(-8)}`;
  const { error } = await user.client.rpc("submit_repair_request", {
    _customer_name: "Storage API Integration",
    _phone: repairRequestPhone,
    _email: null,
    _device_brand: "Test",
    _device_model: "Test",
    _issue: "Test",
    _description: null,
    _preferred_date: null,
    _image_urls: [path],
  });
  assert.ifError(error);

  return path;
}

async function cleanup() {
  if (createdPaths.size > 0) {
    const { error } = await admin.storage.from(BUCKET).remove([...createdPaths]);
    if (error) {
      console.error(`cleanup: could not remove Storage objects: ${error.message}`);
    }
  }

  if (db) {
    if (repairRequestPhone) {
      await db.query("delete from public.repair_requests where phone = $1", [
        repairRequestPhone,
      ]);
    }

    if (createdUserIds.length > 0) {
      await db.query("delete from public.user_roles where user_id = any($1::uuid[])", [
        createdUserIds,
      ]);
    }

    if (createdTokens.size > 0) {
      await db.query(
        "delete from private.request_upload_sessions where token = any($1::uuid[])",
        [[...createdTokens]],
      );
    }
  }

  for (const userId of createdUserIds) {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) {
      console.error(`cleanup: could not delete test user ${userId}: ${error.message}`);
    }
  }

  if (db) {
    await db.end();
  }
}

try {
  db = new Client({ connectionString: dbUrl });
  await db.connect();

  const owner = await createTestUser("owner");
  const otherUser = await createTestUser("other");
  const staff = await createTestUser("staff");

  const { error: roleError } = await admin
    .from("user_roles")
    .insert({ user_id: staff.id, role: "staff" });
  assert.ifError(roleError);

  const submittedPath = await setupSubmittedPhoto(owner);

  await test("owner can delete an object in their own unconsumed session", async () => {
    const { token } = await createSession(owner.id, "198.51.100.10");
    const path = `${token}/owner.jpg`;
    await upload(owner.client, path);
    await assertRemovalSucceeded(owner.client, path, "owner delete");
    await readSessionCount(token);
    const { error } = await owner.client.rpc("release_request_upload_slot", {
      _object_name: path,
    });
    assert.ifError(error);
    assert.equal(await readSessionCount(token), 0, "owner delete should free the slot");
  });

  await test("another authenticated user cannot delete it", async () => {
    const { token } = await createSession(owner.id, "198.51.100.11");
    const path = `${token}/protected.jpg`;
    await upload(owner.client, path);

    await assertRemovalDenied(otherUser.client, path, "cross-user delete");
    assert.equal(await readSessionCount(token), 1, "a denied delete must not release a slot");

    await assertRemovalSucceeded(owner.client, path, "owner cleanup");
    assert.equal(await readSessionCount(token), 0, "owner cleanup should free the slot");
  });

  await test("a guest can delete their own object with the independent deletion secret", async () => {
    const guest = newClient();
    const { token, deletionSecret } = await createSession(null, "198.51.100.12");
    const path = `${token}/guest.jpg`;
    await upload(guest, path);

    await assertRemovalSucceeded(guest, path, "guest delete", deletionSecret);

    const { error } = await guest.rpc("release_request_upload_slot", {
      _object_name: path,
    });
    assert.ifError(error);
    assert.equal(await readSessionCount(token), 0, "guest delete should free the slot");
  });

  await test("a guest cannot delete another guest's object using a different session token", async () => {
    const firstGuest = newClient();
    const firstSession = await createSession(null, "198.51.100.13");
    const secondGuest = newClient();
    const secondSession = await createSession(null, "198.51.100.14");
    const firstGuestPath = `${firstSession.token}/guest.jpg`;
    await upload(firstGuest, firstGuestPath);

    await assertRemovalDenied(
      secondGuest,
      firstGuestPath,
      "guest cross-session delete",
      secondSession.deletionSecret,
    );

    await assertRemovalSucceeded(
      firstGuest,
      firstGuestPath,
      "first guest own delete",
      firstSession.deletionSecret,
    );
  });

  await test("a wrong deletion secret is rejected and does not release the slot", async () => {
    const guest = newClient();
    const { token, deletionSecret } = await createSession(null, "198.51.100.15");
    const path = `${token}/wrong-secret.jpg`;
    await upload(guest, path);

    await assertRemovalDenied(guest, path, "guest wrong-secret delete", "not-the-real-secret");

    assert.equal(await readSessionCount(token), 1, "a denied delete must not release a slot");
  });

  await test("a consumed session cannot delete submitted photos, and staff cannot delete customer photos", async () => {
    await assertRemovalDenied(owner.client, submittedPath, "consumed session delete");

    await assertRemovalDenied(staff.client, submittedPath, "staff delete");

    const { data, error } = await staff.client.storage
      .from(BUCKET)
      .createSignedUrl(submittedPath, 60);
    assert.ifError(error);
    assert.ok(data?.signedUrl, "signed URL");

    const response = await fetch(data.signedUrl);
    assert.equal(response.status, 200, "signed URL should return the object");
  });

  await test("a guest upload reserves a slot in the same transaction", async () => {
    const guest = newClient();
    const { token } = await createSession(null, "198.51.100.30");
    const before = await readSessionCount(token);
    console.log(`    counter before: ${before}`);
    await upload(guest, `${token}/quota-guest.jpg`);
    const after = await readSessionCount(token);
    console.log(`    counter after: ${after}`);
    assert.equal(before, 0, "a fresh session starts with zero uploads");
    assert.equal(after, 1, "a committed guest upload must reserve a slot");
  });

  await test("an authenticated upload reserves a slot in the same transaction", async () => {
    const { token } = await createSession(owner.id, "198.51.100.31");
    console.log(`    counter before: ${await readSessionCount(token)}`);
    await upload(owner.client, `${token}/quota-auth.jpg`);
    const after = await readSessionCount(token);
    console.log(`    counter after: ${after}`);
    assert.equal(after, 1, "a committed authenticated upload must reserve a slot");
  });

  await test("an unauthorized upload does not reserve a slot", async () => {
    const { token } = await createSession(owner.id, "198.51.100.32");
    const path = `${token}/quota-cross-user.jpg`;
    console.log(`    counter before: ${await readSessionCount(token)}`);
    const error = await uploadExpectingFailure(otherUser.client, path);
    assert.ok(error, "a cross-user upload must be rejected");
    console.log(`    rejected with: ${error.message}`);
    assert.equal(await readSessionCount(token), 0, "a denied upload must not reserve a slot");
    assert.equal(await objectExists(path), false, "a denied upload must not create the object");
  });

  await test("a failed upload does not reserve a slot", async () => {
    const guest = newClient();
    const { token } = await createSession(null, "198.51.100.33");
    console.log(`    counter before: ${await readSessionCount(token)}`);
    const error = await uploadExpectingFailure(guest, `${randomUUID()}/quota-no-session.jpg`);
    assert.ok(error, "an upload without a session must be rejected");
    console.log(`    rejected with: ${error.message}`);
    assert.match(error.message, /Upload session is invalid/);
    assert.equal(
      await readSessionCount(token),
      0,
      "a failed upload must not reserve a slot on the unrelated session",
    );
  });

  await test("five uploads fill the session and the sixth is rejected", async () => {
    const guest = newClient();
    const { token } = await createSession(null, "198.51.100.34");
    for (let i = 1; i <= 5; i += 1) {
      await upload(guest, `${token}/quota-${i}.jpg`);
      console.log(`    counter after upload ${i}: ${await readSessionCount(token)}`);
    }
    assert.equal(await readSessionCount(token), 5, "five uploads must reserve five slots");
    const error = await uploadExpectingFailure(guest, `${token}/quota-6.jpg`);
    assert.ok(error, "the sixth upload must be rejected");
    console.log(`    sixth upload rejected with: ${error.message}`);
    assert.match(error.message, /Upload session is full/, "the sixth upload must hit the quota");
    assert.equal(await readSessionCount(token), 5, "the rejected upload must not reserve a slot");
    assert.equal(await storedObjectCount(token), 5, "only five objects are stored");
  });

  await test("two concurrent uploads cannot both take the last slot", async () => {
    const first = newClient();
    const second = newClient();
    const { token } = await createSession(null, "198.51.100.35");
    for (let i = 1; i <= 4; i += 1) {
      await upload(first, `${token}/race-${i}.jpg`);
    }
    assert.equal(await readSessionCount(token), 4, "four uploads reserve four slots");
    const attempts = await Promise.all([
      attemptUpload(first, `${token}/race-5a.jpg`),
      attemptUpload(second, `${token}/race-5b.jpg`),
    ]);
    const failures = attempts.filter((attempt) => attempt.error);
    const successes = attempts.length - failures.length;
    console.log(`    concurrent attempts succeeded: ${successes}/2`);
    for (const failure of failures) {
      console.log(`    losing attempt rejected with: ${failure.error.message}`);
      assert.match(
        failure.error.message,
        /Upload session is full/,
        "the losing concurrent upload must hit the quota",
      );
    }
    assert.equal(successes, 1, "exactly one concurrent upload may take the last slot");
    assert.equal(await readSessionCount(token), 5, "the session must hold exactly five slots");
    assert.equal(await storedObjectCount(token), 5, "exactly five objects are stored");
  });

  await test("a released slot can be reused by a later upload", async () => {
    const guest = newClient();
    const { token, deletionSecret } = await createSession(null, "198.51.100.36");
    const firstPath = `${token}/reuse-1.jpg`;
    await upload(guest, firstPath);
    assert.equal(await readSessionCount(token), 1, "the first upload reserves the slot");
    await assertRemovalSucceeded(guest, firstPath, "reuse delete", deletionSecret);
    const { error } = await guest.rpc("release_request_upload_slot", {
      _object_name: firstPath,
    });
    assert.ifError(error);
    console.log(`    counter after release: ${await readSessionCount(token)}`);
    assert.equal(await readSessionCount(token), 0, "the release frees the slot");
    await upload(guest, `${token}/reuse-2.jpg`);
    assert.equal(await readSessionCount(token), 1, "the freed slot can be reused");
  });

  await test("an active deletion claim blocks uploads until the claim is finalized", async () => {
    const guest = newClient();
    const { token } = await createSession(null, "198.51.100.37");
    const firstPath = `${token}/claim-1.jpg`;
    const secondPath = `${token}/claim-2.jpg`;
    await upload(guest, firstPath);
    assert.equal(await readSessionCount(token), 1, "the first upload reserves the slot");

    const { data: claimId, error: claimError } = await admin.rpc("begin_request_upload_deletion", {
      _object_path: firstPath,
      _token: token,
    });
    assert.ifError(claimError);
    console.log(`    claim id: ${claimId}`);

    const error = await uploadExpectingFailure(guest, secondPath);
    assert.ok(error, "an upload during an active deletion claim must be rejected");
    console.log(`    blocked with: ${error.message}`);
    assert.match(error.message, /Upload session has an active deletion claim/);
    assert.equal(await readSessionCount(token), 1, "the blocked upload must not reserve a slot");
    assert.equal(await storedObjectCount(token), 1, "the blocked upload must not create an object");

    // Mirror the Edge Function's finalize flow: remove, finalize, release.
    const { error: removeError } = await admin.storage.from(BUCKET).remove([firstPath]);
    assert.ifError(removeError);
    const { error: finalizeError } = await admin.rpc("finalize_request_upload_deletion", {
      _claim_id: claimId,
      _object_path: firstPath,
      _object_existed: true,
    });
    assert.ifError(finalizeError);
    const { error: releaseError } = await admin.rpc("release_request_upload_slot", {
      _object_name: firstPath,
    });
    assert.ifError(releaseError);
    console.log(`    counter after finalize and release: ${await readSessionCount(token)}`);

    await upload(guest, secondPath);
    assert.equal(await readSessionCount(token), 1, "uploads resume after the claim is finalized");
  });

  await test("a multi-row insert that exceeds the limit rolls back completely", async () => {
    const { token } = await createSession(null, "198.51.100.38");
    console.log(`    counter before: ${await readSessionCount(token)}`);
    const bulkInsert = (rows) =>
      `insert into storage.objects (bucket_id, name) ` +
      `select 'request-attachments', '${token}/multi-' || i || '.jpg' ` +
      `from generate_series(1, ${rows}) i`;
    await assert.rejects(
      () => db.query(bulkInsert(6)),
      (error) => {
        console.log(`    six-row insert rejected with: ${error.message}`);
        return /Upload session is full/.test(error.message);
      },
      "the six-row insert must be rejected by the quota",
    );
    assert.equal(await readSessionCount(token), 0, "the rolled-back insert must not reserve slots");
    assert.equal(
      await storedObjectCount(token),
      0,
      "the rolled-back insert must not create objects",
    );
    await db.query(bulkInsert(5));
    for (let i = 1; i <= 5; i += 1) {
      createdPaths.add(`${token}/multi-${i}.jpg`);
    }
    console.log(`    counter after the five-row insert: ${await readSessionCount(token)}`);
    assert.equal(await readSessionCount(token), 5, "a five-row insert reserves five slots");
  });
} finally {
  await cleanup();
}

const failed = results.filter((result) => !result.ok);
console.log(
  `\n${results.length - failed.length}/${results.length} Storage API integration tests passed.`,
);

if (failed.length > 0) {
  process.exitCode = 1;
}
