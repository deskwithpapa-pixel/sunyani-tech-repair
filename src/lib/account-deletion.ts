import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { AuthError } from "@supabase/supabase-js";

const DELETE_FAILURE_MESSAGE = "Account deletion could not be completed. Please try again.";
const REAUTH_WINDOW_SECONDS = 10 * 60;
const STAFF_ROLES = new Set(["super_admin", "admin", "staff"]);

// Supabase Auth Admin API error codes
const AUTH_USER_NOT_FOUND_CODES = new Set(["user_not_found", "not_found", "404"]);

interface AuthErrorLike {
  code?: string | undefined;
  status?: number | undefined;
  message?: string | undefined;
}

function isUserNotFoundError(error: AuthErrorLike | null): boolean {
  if (!error) return false;
  if (error.code && AUTH_USER_NOT_FOUND_CODES.has(error.code)) return true;
  if (error.status === 404) return true;
  // Fallback: only if message explicitly indicates not found and no other error indicators
  if (error.message && /^user not found$/i.test(error.message.trim())) return true;
  return false;
}

function ensureNoError(error: AuthErrorLike | null, action: string): void {
  if (!error) return;
  console.error(
    `[account-deletion] ${action}: ${error.message ?? "unknown error"}`,
    error.code ? ` (code: ${error.code})` : "",
    error.status ? ` (status: ${error.status})` : "",
  );
  throw new Error(DELETE_FAILURE_MESSAGE);
}

async function verifyRecentAuth(userId: string, claims: Record<string, unknown>): Promise<void> {
  // Verify user exists in Auth
  const {
    data: { user: authUser },
    error: userError,
  } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (userError || !authUser) throw new Error("Account not found");

  // Verify recent authentication via AMR claim timestamps (password re-auth)
  // Require a valid AMR entry with method "pwd" or "password" and a timestamp within the window
  const amrRaw = claims["amr"];
  const amr: unknown[] = Array.isArray(amrRaw) ? amrRaw : [];
  const amrTimestamp = amr.reduce((max: number, entry: unknown) => {
    if (typeof entry !== "object" || entry === null) return max;
    const e = entry as Record<string, unknown>;
    const methodRaw = e["method"];
    if (typeof methodRaw !== "string") return max;
    if (methodRaw !== "pwd" && methodRaw !== "password") return max;
    const tsRaw = e["timestamp"];
    if (typeof tsRaw !== "number") return max;
    return Math.max(max, tsRaw);
  }, 0);

  // AMR timestamp is the primary (and now only) proof of fresh password auth
  if (!amrTimestamp || Date.now() / 1000 - amrTimestamp > REAUTH_WINDOW_SECONDS) {
    throw new Error("Please verify your password again before requesting account deletion.");
  }
}

async function checkStaffRoles(userId: string): Promise<void> {
  const { data: roles, error: rolesError } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  ensureNoError(rolesError as AuthErrorLike | null, "check staff roles");
  if (roles?.some((r: { role: string }) => STAFF_ROLES.has(r.role))) {
    throw new Error("Staff accounts cannot be deleted from the customer dashboard.");
  }
}

export const requestAccountDeletion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ confirmation: z.literal("DELETE") }))
  .handler(async ({ context }) => {
    const { userId, claims } = context;

    await verifyRecentAuth(userId, claims);
    await checkStaffRoles(userId);

    // Check for existing pending deletion
    const { data: existing, error: existingError } = await supabaseAdmin
      .from("deletion_status")
      .select("id, status")
      .eq("user_id", userId)
      .in("status", ["pending", "database_completed", "auth_deletion_pending"])
      .maybeSingle();
    ensureNoError(existingError as AuthErrorLike | null, "check existing deletion");
    if (existing) {
      throw new Error("A deletion request is already in progress for this account.");
    }

    // Create deletion status record (service_role via public wrapper)
    const { data: statusId, error: statusError } = await supabaseAdmin.rpc(
      "create_deletion_request",
      { _user_id: userId },
    );
    ensureNoError(statusError as AuthErrorLike | null, "create deletion request");

    return {
      ok: true,
      status: "pending" as const,
      message: "Deletion request created. The process will begin shortly.",
    };
  });

export const processAccountDeletion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ confirmation: z.literal("DELETE") }))
  .handler(async ({ context }) => {
    const { userId, claims } = context;

    await verifyRecentAuth(userId, claims);
    await checkStaffRoles(userId);

    // Verify deletion request exists and is pending
    const { data: statusRecord, error: statusError } = await supabaseAdmin
      .from("deletion_status")
      .select("id, status")
      .eq("user_id", userId)
      .eq("status", "pending")
      .maybeSingle();
    ensureNoError(statusError as AuthErrorLike | null, "check deletion status");
    if (!statusRecord) {
      throw new Error("No pending deletion request found. Please request deletion first.");
    }

    // Execute atomic preservation phase (service_role via public wrapper RPC)
    const { error: preserveError } = await supabaseAdmin.rpc("preserve_account_data_for_deletion", {
      _user_id: userId,
    });
    if (preserveError) {
      await supabaseAdmin.rpc("fail_deletion", {
        _user_id: userId,
        _error_message: preserveError.message,
      });
      ensureNoError(preserveError as AuthErrorLike | null, "preserve account data");
    }

    // Mark auth deletion pending (service_role via public wrapper)
    const { error: markAuthError } = await supabaseAdmin.rpc("mark_auth_deletion_pending", {
      _user_id: userId,
    });
    ensureNoError(markAuthError as AuthErrorLike | null, "mark auth deletion pending");

    // Delete Supabase Auth user (service_role Admin API)
    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId, false);
    if (authError) {
      if (!isUserNotFoundError(authError)) {
        await supabaseAdmin.rpc("fail_deletion", {
          _user_id: userId,
          _error_message: `Auth deletion failed: ${authError.message}`,
        });
        ensureNoError(authError, "auth delete");
      }
      // If user_not_found, the Auth user is already gone; proceed to mark complete
    }

    // Mark deletion complete (service_role via public wrapper)
    const { error: completeError } = await supabaseAdmin.rpc("complete_deletion", {
      _user_id: userId,
    });
    ensureNoError(completeError as AuthErrorLike | null, "complete deletion");

    return { ok: true, status: "completed" as const };
  });

export const retryAuthDeletion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const { userId } = context;

    // Check deletion status - ONLY allow retry from states where database phase is confirmed complete
    // failed is excluded because we don't know which phase failed; retrying auth deletion would skip preservation
    const { data: statusRecord, error: statusError } = await supabaseAdmin
      .from("deletion_status")
      .select("id, status, database_completed_at")
      .eq("user_id", userId)
      .in("status", ["database_completed", "auth_deletion_pending"])
      .maybeSingle();
    ensureNoError(statusError as AuthErrorLike | null, "check deletion status for retry");

    if (!statusRecord) {
      throw new Error(
        "No deletion request found that can be retried. Database phase must be complete.",
      );
    }

    // Verify database phase actually completed (defense in depth)
    if (!statusRecord.database_completed_at) {
      throw new Error("Database phase not confirmed complete. Cannot retry auth deletion.");
    }

    // Check if Auth user still exists using proper error code checking
    const {
      data: { user: authUser },
      error: userError,
    } = await supabaseAdmin.auth.admin.getUserById(userId);

    if (!userError && authUser) {
      // Auth user still exists - retry deletion
      const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId, false);
      if (authError && !isUserNotFoundError(authError)) {
        ensureNoError(authError, "retry auth delete");
      }
    } else if (userError && !isUserNotFoundError(userError)) {
      // getUserById failed for a reason other than user not found (network, permission, timeout)
      // Do NOT assume user is gone - throw to keep record retryable
      ensureNoError(userError, "verify auth user existence for retry");
    }
    // If userError is user_not_found or !authUser, the Auth user is already gone - proceed to mark complete

    // Mark complete (service_role via public wrapper)
    const { error: completeError } = await supabaseAdmin.rpc("complete_deletion", {
      _user_id: userId,
    });
    ensureNoError(completeError as AuthErrorLike | null, "complete deletion on retry");

    return { ok: true, status: "completed" as const };
  });

export const getDeletionStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const { userId } = context;

    const { data, error } = await supabaseAdmin
      .from("deletion_status")
      .select("status, requested_at, database_completed_at, auth_deleted_at, error_message")
      .eq("user_id", userId)
      .maybeSingle();

    if (error && !/not found/i.test(error.message)) {
      throw new Error("Failed to fetch deletion status");
    }

    return { status: data?.status ?? null, ...(data as Record<string, unknown>) };
  });
