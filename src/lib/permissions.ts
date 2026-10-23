// UI-only mirror of public.has_permission(). The database enforces access; this only hides controls.
export type AdminRole = "super_admin" | "admin" | "staff";
export type Permission =
  | "manage_products" | "manage_orders" | "manage_inventory" | "manage_customers"
  | "manage_repairs" | "manage_reviews" | "manage_messages" | "view_reports"
  | "manage_settings" | "manage_admins";

const STAFF: Permission[] = ["manage_orders", "manage_repairs", "manage_messages"];

export function roleCan(role: AdminRole | null, perm: Permission) {
  if (!role) return false;
  if (role === "super_admin") return true;
  if (role === "admin") return perm !== "manage_admins";
  return STAFF.includes(perm);
}

export const ROLE_LABEL: Record<AdminRole, string> = { super_admin: "Super Admin", admin: "Admin", staff: "Staff" };

/**
 * Turns Postgres/RLS failures into a message staff can act on. Write access is
 * enforced by row level security, so a rejected mutation usually means the
 * signed-in account lacks the permission (or the session expired).
 */
export function adminErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? "");
  if (/row-level security|permission denied|insufficient privilege|jwt|not authorized/i.test(message)) {
    return "You don't have permission to make this change. Ask a store admin for access.";
  }
  return message || "Something went wrong. Please try again.";
}
