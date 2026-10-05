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
