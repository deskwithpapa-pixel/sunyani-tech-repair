// Deletes one photo from an unconsumed request upload session using a durable
// deletion claim to prevent concurrent request submission.
//
// The caller must prove ownership of the session:
//   * authenticated sessions require a verified JWT whose subject matches the
//     session owner;
//   * guest sessions require the independent deletion secret returned when the
//     session was created. The upload path/token alone is not sufficient.
//
// The deletion process is transactional:
//   1. Verify the caller and deletion secret.
//   2. Create a deletion claim in the database (locks session row).
//   3. Delete through the Supabase Storage API.
//   4. Finalize the claim only after confirmed successful deletion.
//   5. Release the upload slot.
//
// If Storage deletion fails, the claim is preserved. A reconciliation function
// (reconcile_upload_deletion_claims) can resolve abandoned claims by checking
// whether the object still exists in Storage.

import { createClient } from "npm:@supabase/supabase-js@2";

const BUCKET = "request-attachments";

const ALLOWED_ORIGINS = new Set([
  "https://iaura.deskwithpapa.workers.dev",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

const UUID_PATTERN =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
const OBJECT_NAME_PATTERN = /^[A-Za-z0-9_-][A-Za-z0-9._/-]*$/;
const MAX_SECRET_LENGTH = 512;

type SessionRow = {
  user_id: string | null;
  expires_at: string;
  consumed_at: string | null;
  deletion_secret_hash: string | null;
};

function isAllowedOrigin(origin: string | null): origin is string {
  return origin !== null && ALLOWED_ORIGINS.has(origin);
}

function corsHeadersFor(request: Request) {
  const headers = new Headers({ Vary: "Origin" });
  const origin = request.headers.get("Origin");
  if (isAllowedOrigin(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set(
      "Access-Control-Allow-Headers",
      "authorization, x-client-info, apikey, content-type",
    );
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  }
  return headers;
}

function jsonResponse(request: Request, body: Record<string, unknown>, status = 200) {
  const headers = corsHeadersFor(request);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  return new Response(JSON.stringify(body), { status, headers });
}

function readServiceKey(): string | null {
  const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (secretKeys) {
    try {
      const parsed = JSON.parse(secretKeys) as Record<string, unknown>;
      const defaultKey = parsed["default"];
      if (typeof defaultKey === "string" && defaultKey.trim()) return defaultKey.trim();
    } catch {
      console.error("[delete-request-photo] SUPABASE_SECRET_KEYS is invalid JSON.");
    }
  }

  const singleKey = Deno.env.get("SUPABASE_SECRET_KEY")?.trim();
  if (singleKey) return singleKey;

  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim() || null;
}

function readSupabaseUrl(): string | null {
  return Deno.env.get("SUPABASE_URL")?.trim().replace(/\/+$/, "") || null;
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded)) as unknown;
    return payload && typeof payload === "object" ? (payload as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function constantTimeEqual(left: string, right: string): boolean {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function isValidObjectPath(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= 255 &&
    OBJECT_NAME_PATTERN.test(value) &&
    !/(^\/|\/$|\/\/|(^|\/)\.\.?(\/|$))/.test(value) &&
    !value.includes(":") &&
    value.includes("/")
  );
}

function sessionTokenFromPath(objectPath: string): string | null {
  const token = objectPath.split("/", 1)[0];
  return token && UUID_PATTERN.test(token) ? token : null;
}

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin");

  if (request.method === "OPTIONS") {
    if (origin && !isAllowedOrigin(origin)) {
      return new Response("Forbidden", { status: 403, headers: { Vary: "Origin" } });
    }
    return new Response("ok", { headers: corsHeadersFor(request) });
  }

  if (request.method !== "POST") {
    return jsonResponse(request, { error: "Method not allowed." }, 405);
  }

  if (origin && !isAllowedOrigin(origin)) {
    return jsonResponse(request, { error: "Origin not allowed." }, 403);
  }

  const supabaseUrl = readSupabaseUrl();
  const serviceKey = readServiceKey();
  if (!supabaseUrl || !serviceKey) {
    console.error("[delete-request-photo] Missing SUPABASE_URL or service-role credentials.");
    return jsonResponse(request, { error: "The deletion service is not configured." }, 500);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(request, { error: "Invalid request body." }, 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonResponse(request, { error: "Invalid request body." }, 400);
  }

  const payload = body as Record<string, unknown>;
  const bucket = payload["bucket"];
  const objectPath = payload["path"];
  const deletionSecret = payload["deletion_secret"];

  if (bucket !== undefined && bucket !== BUCKET) {
    return jsonResponse(request, { error: "Invalid request bucket." }, 400);
  }

  if (typeof objectPath !== "string" || !isValidObjectPath(objectPath)) {
    return jsonResponse(request, { error: "Invalid photo path." }, 400);
  }

  if (
    deletionSecret !== undefined &&
    deletionSecret !== null &&
    (typeof deletionSecret !== "string" ||
      deletionSecret.length === 0 ||
      deletionSecret.length > MAX_SECRET_LENGTH)
  ) {
    return jsonResponse(request, { error: "Invalid deletion secret." }, 400);
  }

  const token = sessionTokenFromPath(objectPath);
  if (!token) {
    return jsonResponse(request, { error: "Invalid photo path." }, 400);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const authorization = request.headers.get("authorization") ?? "";
  const bearer = authorization.replace(/^Bearer\s+/i, "").trim();
  let callerId: string | null = null;
  let callerRole: string | null = null;

  if (bearer) {
    const jwtPayload = decodeJwtPayload(bearer);
    if (!jwtPayload) {
      return jsonResponse(request, { error: "Unauthorized." }, 401);
    }

    callerRole = typeof jwtPayload.role === "string" ? jwtPayload.role : null;
    const subject = typeof jwtPayload.sub === "string" ? jwtPayload.sub.trim() : null;

    if (callerRole === "service_role") {
      return jsonResponse(request, { error: "Forbidden." }, 403);
    }

    if (subject) {
      if (!UUID_PATTERN.test(subject)) {
        return jsonResponse(request, { error: "Unauthorized." }, 401);
      }

      const { data, error } = await admin.auth.getUser(bearer);
      if (error || !data.user) {
        return jsonResponse(request, { error: "Unauthorized." }, 401);
      }
      callerId = data.user.id;
    } else if (callerRole !== "anon" && callerRole !== null) {
      return jsonResponse(request, { error: "Unauthorized." }, 401);
    }
  }

  // Step 1: Verify session and deletion secret
  const { data: sessionData, error: sessionError } = await admin.rpc(
    "get_request_upload_deletion_session",
    { _token: token },
  );

  if (sessionError) {
    console.error("[delete-request-photo] Session lookup failed:", sessionError.message);
    return jsonResponse(request, { error: "Could not remove that photo." }, 500);
  }

  const rows = (sessionData ?? []) as SessionRow[];
  const session = rows[0];
  if (!session) {
    return jsonResponse(request, { error: "Photo not found." }, 404);
  }

  if (session.consumed_at !== null || new Date(session.expires_at).getTime() <= Date.now()) {
    return jsonResponse(request, { error: "Photo not found." }, 404);
  }

  if (session.user_id !== null) {
    // Authenticated sessions are bound to the Auth identity that created them.
    if (!callerId || callerId !== session.user_id) {
      return jsonResponse(request, { error: "Photo not found." }, 404);
    }
  } else {
    // Guest sessions are bound to the independent deletion secret.
    if (callerId !== null) {
      return jsonResponse(request, { error: "Photo not found." }, 404);
    }
    if (callerRole !== null && callerRole !== "anon") {
      return jsonResponse(request, { error: "Photo not found." }, 404);
    }
    if (typeof deletionSecret !== "string" || !session.deletion_secret_hash) {
      return jsonResponse(request, { error: "Photo not found." }, 404);
    }

    const presentedHash = await sha256Hex(deletionSecret);
    if (!constantTimeEqual(presentedHash, session.deletion_secret_hash)) {
      return jsonResponse(request, { error: "Photo not found." }, 404);
    }
  }

  // Step 2: Create deletion claim (locks session row, prevents concurrent submission)
  const { data: claimData, error: claimError } = await admin.rpc("begin_request_upload_deletion", {
    _token: token,
    _object_path: objectPath,
  });

  if (claimError) {
    // If the error indicates the session was consumed or an active claim exists,
    // the photo may already be submitted or being deleted by another process.
    // Also handle conflict errors from concurrent operations.
    if (
      claimError.code === "P0001" ||
      claimError.message?.includes("active deletion claim") ||
      claimError.code === "40P01"
    ) {
      // serialization_failure
      console.warn("[delete-request-photo] Session claim conflict:", claimError.message);
      return jsonResponse(request, { error: "Photo not found." }, 404);
    }
    console.error("[delete-request-photo] Claim creation failed:", claimError.message);
    return jsonResponse(request, { error: "Could not remove that photo." }, 500);
  }

  // begin_request_upload_deletion returns the new claim id as a scalar JSON
  // number (SQL bigint), not an object or array. Reject null, objects, arrays
  // and any non-positive, non-safe-integer value so the claim is never
  // finalized with an invalid identifier.
  const claimId = claimData;
  if (typeof claimId !== "number" || !Number.isSafeInteger(claimId) || claimId <= 0) {
    console.error("[delete-request-photo] Claim ID not returned from RPC");
    return jsonResponse(request, { error: "Could not remove that photo." }, 500);
  }

  // Verify the claim was created successfully by checking it exists
  const { data: claimCheck, error: claimCheckError } = await admin.rpc(
    "has_active_deletion_claim",
    { _token: token },
  );
  if (claimCheckError || claimCheck !== true) {
    console.warn(
      "[delete-request-photo] Claim verification failed (claim may have been consumed):",
      claimCheckError?.message ?? "claim not found",
    );
    return jsonResponse(request, { error: "Photo not found." }, 404);
  }


  // Step 3: Delete through Storage API
  const { error: removeError } = await admin.storage
    .from(BUCKET)
    .remove([objectPath]);

  if (removeError) {
    console.error(
      "[delete-request-photo] Storage removal failed:",
      removeError.message,
    );
    // Keep the claim active if removal could not be confirmed.
    return jsonResponse(request, { error: "Could not remove that photo." }, 500);
  }

  // Step 4: Verify the exact object is absent before finalizing the claim.
  const separatorIndex = objectPath.lastIndexOf("/");
  const folder = objectPath.slice(0, separatorIndex);
  const fileName = objectPath.slice(separatorIndex + 1);

  const { data: remainingObjects, error: verifyError } = await admin.storage
    .from(BUCKET)
    .list(folder, { search: fileName, limit: 100, offset: 0 });

  if (verifyError) {
    console.error(
      "[delete-request-photo] Storage verification failed:",
      verifyError.message,
    );
    // Do not finalize or release the slot without confirmation.
    return jsonResponse(request, { error: "Could not verify photo removal." }, 500);
  }

  const objectStillExists =
    Array.isArray(remainingObjects) &&
    remainingObjects.some((item) => item.name === fileName);

  if (objectStillExists) {
    console.error(
      "[delete-request-photo] Object still exists after removal:",
      objectPath,
    );
    return jsonResponse(request, { error: "Could not confirm photo removal." }, 500);
  }

  const { error: finalizeError } = await admin.rpc("finalize_request_upload_deletion", {
    _claim_id: claimId,
    _object_path: objectPath,
    _object_existed: false,
  });

  if (finalizeError) {
    console.error(
      "[delete-request-photo] Claim finalization failed:",
      finalizeError.message,
    );
    return jsonResponse(request, { error: "Could not remove that photo." }, 500);
  }


  // Step 5: Release the upload slot (best effort)
  const { error: releaseError } = await admin.rpc("release_request_upload_slot", {
    _object_name: objectPath,
  });
  if (releaseError) {
    console.warn("[delete-request-photo] Slot release failed:", releaseError.message);
  }

  return jsonResponse(request, { deleted: true });
});
