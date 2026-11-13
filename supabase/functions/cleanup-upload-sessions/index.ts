// Cleanup for expired, unconsumed request upload sessions.
//
// Invoked by pg_cron/pg_net (see 20261109120002_upload_session_hardening.sql)
// or manually with a service-role bearer token. It never deletes photos that
// belong to a submitted request:
//   * public.get_expired_upload_sessions() only returns unconsumed sessions
//     whose objects are not referenced by any request row.
//   * The session row is removed only after the Storage API reports success.
//   * Repeat runs are safe: finalize_upload_session_cleanup() returns false
//     when objects remain or the session is already gone.

import { createClient } from "npm:@supabase/supabase-js@2";

const BUCKET = "request-attachments";
const SESSION_BATCH = 20;
const MAX_BATCHES = 3;
const OBJECT_PAGE_SIZE = 100;
const MAX_OBJECTS_PER_SESSION = 500;

function readServiceKey(): string | null {
  const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (secretKeys) {
    try {
      const parsed = JSON.parse(secretKeys) as Record<string, unknown>;
      const defaultKey = parsed["default"];
      if (typeof defaultKey === "string" && defaultKey.trim()) return defaultKey.trim();
    } catch {
      console.error("[cleanup-upload-sessions] SUPABASE_SECRET_KEYS is invalid JSON.");
    }
  }

  const singleKey = Deno.env.get("SUPABASE_SECRET_KEY")?.trim();
  if (singleKey) return singleKey;

  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim() || null;
}

function readSupabaseUrl(): string | null {
  return Deno.env.get("SUPABASE_URL")?.trim().replace(/\/+$/, "") || null;
}

function constantTimeEqual(left: string, right: string): boolean {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

type ExpiredSession = { token: string; expires_at: string };

type Summary = {
  sessions: number;
  deletedSessions: number;
  deletedObjects: number;
  retried: number;
  errors: string[];
};

async function listObjectPaths(
  admin: ReturnType<typeof createClient>,
  token: string,
): Promise<{ paths: string[]; error: string | null }> {
  const paths: string[] = [];

  for (let offset = 0; offset < MAX_OBJECTS_PER_SESSION; offset += OBJECT_PAGE_SIZE) {
    const { data, error } = await admin.storage.from(BUCKET).list(token, {
      limit: OBJECT_PAGE_SIZE,
      offset,
    });

    if (error) return { paths, error: error.message };

    const entries = data ?? [];
    for (const entry of entries) {
      // Folders are returned with a null id; only files are removable.
      if (!entry?.name || entry.id === null) continue;
      paths.push(`${token}/${entry.name}`);
    }

    if (entries.length < OBJECT_PAGE_SIZE) break;
  }

  return { paths, error: null };
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }

  if (request.method !== "POST") {
    return json({ error: "Method not allowed." }, 405);
  }

  const supabaseUrl = readSupabaseUrl();
  const serviceKey = readServiceKey();
  if (!supabaseUrl || !serviceKey) {
    console.error("[cleanup-upload-sessions] Missing SUPABASE_URL or service-role credentials.");
    return json({ error: "Cleanup service is not configured." }, 500);
  }

  const authorization = request.headers.get("authorization") ?? "";
  const presented = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!presented || !constantTimeEqual(presented, serviceKey)) {
    return json({ error: "Unauthorized." }, 401);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const summary: Summary = {
    sessions: 0,
    deletedSessions: 0,
    deletedObjects: 0,
    retried: 0,
    errors: [],
  };
  // Recover abandoned photo-deletion claims before cleaning expired sessions.
  let reconciliationFailed = false;

  const { data: reconciliation, error: reconciliationError } = await admin.rpc(
    "reconcile_upload_deletion_claims",
  );

  if (reconciliationError) {
    reconciliationFailed = true;
    summary.errors.push(
      `reconcile deletion claims: ${reconciliationError.message}`,
    );
  } else if (Array.isArray(reconciliation) && reconciliation.length > 0) {
    const result = reconciliation[0];
    const claimErrors = Array.isArray(result.errors) ? result.errors : [];

    if (claimErrors.length > 0) {
      reconciliationFailed = true;
      summary.errors.push(...claimErrors);
    }

    console.log("[cleanup-upload-sessions] Deletion claims reconciled:", {
      totalClaims: result.total_claims,
      resolved: result.resolved,
      stillPending: result.still_pending,
      stale: result.stale,
    });
  } else {
    reconciliationFailed = true;
    summary.errors.push(
      "reconcile deletion claims: no reconciliation result was returned",
    );
  }

  for (let batch = 0; batch < MAX_BATCHES; batch += 1) {
    const { data, error } = await admin.rpc("get_expired_upload_sessions", {
      _limit: SESSION_BATCH,
    });

    if (error) {
      summary.errors.push(`list sessions: ${error.message}`);
      return json(summary, 500);
    }

    const sessions = (data ?? []) as ExpiredSession[];
    if (sessions.length === 0) break;

    let progressed = false;

    for (const session of sessions) {
      summary.sessions += 1;
      const token = session.token;

      const listed = await listObjectPaths(admin, token);
      if (listed.error) {
        summary.retried += 1;
        summary.errors.push(`list ${token}: ${listed.error}`);
        continue;
      }

      if (listed.paths.length > 0) {
        const { error: removeError } = await admin.storage.from(BUCKET).remove(listed.paths);
        if (removeError) {
          // Leave the session row in place so the next run retries it.
          summary.retried += 1;
          summary.errors.push(`remove ${token}: ${removeError.message}`);
          continue;
        }
        summary.deletedObjects += listed.paths.length;
      }

      const { data: finalized, error: finalizeError } = await admin.rpc(
        "finalize_upload_session_cleanup",
        { _token: token },
      );

      if (finalizeError) {
        summary.retried += 1;
        summary.errors.push(`finalize ${token}: ${finalizeError.message}`);
        continue;
      }

      if (finalized === true) {
        summary.deletedSessions += 1;
        progressed = true;
      } else {
        // Objects remain (partial delete) or the session was consumed or
        // already cleaned between calls. Retry on the next scheduled run.
        summary.retried += 1;
      }
    }

    if (!progressed) break;
    if (sessions.length < SESSION_BATCH) break;
  }

  return json(summary, reconciliationFailed ? 500 : 200);
});
