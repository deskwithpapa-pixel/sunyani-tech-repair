import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const DELETE_FAILURE_MESSAGE = "Account deletion could not be completed. Please try again.";
const REAUTH_WINDOW_SECONDS = 10 * 60;
const BUCKET = "request-attachments";
const STAFF_ROLES = new Set(["super_admin", "admin", "staff"]);
const REQUEST_TABLES = ["repair_requests", "trade_in_requests", "sell_requests"] as const;

type RequestRow = {
  id: string;
  image_urls: string[] | null;
  photo_url: string | null;
};

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function normalizeStoragePath(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || /^(?:blob:|data:)/i.test(trimmed)) return null;
  if (!/^https?:\/\//i.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    const markers = [
      "/storage/v1/object/public/request-attachments/",
      "/storage/v1/object/sign/request-attachments/",
      "/storage/v1/object/authenticated/request-attachments/",
    ];
    for (const marker of markers) {
      const idx = url.pathname.indexOf(marker);
      if (idx >= 0) {
        const path = url.pathname.slice(idx + marker.length);
        return path ? decodeURIComponent(path) : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

function ensureNoError(error: { message: string } | null, action: string): void {
  if (!error) return;
  console.error(`[account-deletion] ${action}: ${error.message}`);
  throw new Error(DELETE_FAILURE_MESSAGE);
}

export const deleteCustomerAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ confirmation: z.literal("DELETE") }))
  .handler(async ({ context }) => {
    const { userId, claims, supabase } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const {
      data: { user: authUser },
      error: userError,
    } = await supabaseAdmin.auth.admin.getUserById(userId);
    if (userError || !authUser) throw new Error("Account not found");

    const amr: unknown[] = Array.isArray(claims.amr) ? claims.amr : [];
    const amrTimestamp = amr.reduce((max: number, entry: unknown) => {
      if (typeof entry !== "object" || entry === null || !("timestamp" in entry)) return max;
      const ts = entry.timestamp;
      return typeof ts === "number" ? Math.max(max, ts) : max;
    }, 0);
    const lastSignIn = authUser.last_sign_in_at ? Date.parse(authUser.last_sign_in_at) / 1000 : 0;
    const verifiedAt = Math.max(amrTimestamp, lastSignIn);
    if (!verifiedAt || Date.now() / 1000 - verifiedAt > REAUTH_WINDOW_SECONDS) {
      throw new Error("Please verify your password again before deleting your account.");
    }

    const { data: roles, error: rolesError } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    ensureNoError(rolesError, "check staff roles");
    if (roles?.some((r) => STAFF_ROLES.has(r.role))) {
      throw new Error("Staff accounts cannot be deleted from the customer dashboard.");
    }

    const userEmail = authUser.email;
    const paths = new Set<string>();
    const requestRows: RequestRow[] = [];

    for (const table of REQUEST_TABLES) {
      const byUser = await supabaseAdmin
        .from(table)
        .select("id,image_urls,photo_url")
        .eq("user_id", userId);
      ensureNoError(byUser.error, `load ${table} by user`);
      for (const row of byUser.data ?? []) requestRows.push(row as RequestRow);

      if (userEmail) {
        const byEmail = await supabaseAdmin
          .from(table)
          .select("id,image_urls,photo_url")
          .ilike("email", escapeLikePattern(userEmail));
        ensureNoError(byEmail.error, `load ${table} by email`);
        for (const row of byEmail.data ?? []) requestRows.push(row as RequestRow);
      }
    }

    for (const row of requestRows) {
      for (const candidate of [...(row.image_urls ?? []), row.photo_url]) {
        if (candidate) {
          const path = normalizeStoragePath(candidate);
          if (path) paths.add(path);
        }
      }
    }

    const pathArray = Array.from(paths);
    for (let i = 0; i < pathArray.length; i += 100) {
      const chunk = pathArray.slice(i, i + 100);
      const { error } = await supabaseAdmin.storage.from(BUCKET).remove(chunk);
      if (error && !/not found|does not exist/i.test(error.message)) {
        console.error(`[account-deletion] storage remove: ${error.message}`);
        throw new Error(DELETE_FAILURE_MESSAGE);
      }
    }

    for (const table of REQUEST_TABLES) {
      ensureNoError(
        (await supabaseAdmin.from(table).delete().eq("user_id", userId)).error,
        `delete ${table} by user`,
      );
      if (userEmail)
        ensureNoError(
          (await supabaseAdmin.from(table).delete().ilike("email", escapeLikePattern(userEmail)))
            .error,
          `delete ${table} by email`,
        );
    }

    if (userEmail)
      ensureNoError(
        (
          await supabaseAdmin
            .from("contact_messages")
            .delete()
            .ilike("email", escapeLikePattern(userEmail))
        ).error,
        "delete contact messages",
      );

    ensureNoError(
      (await supabaseAdmin.from("orders").delete().eq("user_id", userId)).error,
      "delete orders",
    );
    ensureNoError(
      (await supabaseAdmin.from("addresses").delete().eq("user_id", userId)).error,
      "delete addresses",
    );
    ensureNoError(
      (await supabaseAdmin.from("wishlist_items").delete().eq("user_id", userId)).error,
      "delete wishlist",
    );
    ensureNoError(
      (await supabaseAdmin.from("reviews").delete().eq("user_id", userId)).error,
      "delete reviews",
    );
    ensureNoError(
      (await supabaseAdmin.from("referrals").delete().eq("referrer_id", userId)).error,
      "delete referrals",
    );
    ensureNoError(
      (await supabaseAdmin.from("affiliates").delete().eq("user_id", userId)).error,
      "delete affiliates",
    );
    ensureNoError(
      (await supabaseAdmin.from("policy_acceptances").delete().eq("user_id", userId)).error,
      "delete policy acceptances",
    );
    ensureNoError(
      (await supabaseAdmin.from("user_roles").delete().eq("user_id", userId)).error,
      "delete user roles",
    );
    ensureNoError(
      (await supabaseAdmin.from("profiles").delete().eq("id", userId)).error,
      "delete profile",
    );

    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId, false);
    if (authError && !/not found/i.test(authError.message)) {
      console.error(`[account-deletion] auth delete: ${authError.message}`);
      throw new Error(DELETE_FAILURE_MESSAGE);
    }

    return { ok: true };
  });
