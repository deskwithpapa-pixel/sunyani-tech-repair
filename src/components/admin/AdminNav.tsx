import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3, Boxes, History, LayoutDashboard, Mail, MoreHorizontal, Package, Settings,
  ShoppingBag, Star, Tags, Upload, Users, Wrench, X,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import type { Permission } from "@/lib/permissions";

type Item = { to: string; label: string; icon: typeof Package; perm?: Permission; badge?: keyof AdminCounts };
type Group = { title: string; items: Item[] };

export const NAV_GROUPS: Group[] = [
  { title: "Overview", items: [{ to: "/admin", label: "Dashboard", icon: LayoutDashboard }] },
  {
    title: "Sell",
    items: [
      { to: "/admin/orders", label: "Orders", icon: ShoppingBag, perm: "manage_orders", badge: "pending" },
      { to: "/admin/products", label: "Products", icon: Package, perm: "manage_products" },
      { to: "/admin/categories", label: "Categories", icon: Tags, perm: "manage_products" },
      { to: "/admin/inventory", label: "Inventory", icon: Boxes, perm: "manage_inventory", badge: "lowStock" },
      { to: "/admin/bulk-import", label: "Bulk import", icon: Upload, perm: "manage_products" },
    ],
  },
  {
    title: "Customers",
    items: [
      { to: "/admin/customers", label: "Customers", icon: Users, perm: "manage_customers" },
      { to: "/admin/repairs", label: "Repairs & trade-ins", icon: Wrench, perm: "manage_repairs", badge: "repairs" },
      { to: "/admin/messages", label: "Messages", icon: Mail, perm: "manage_messages", badge: "messages" },
      { to: "/admin/reviews", label: "Reviews", icon: Star, perm: "manage_reviews" },
    ],
  },
  {
    title: "Store",
    items: [
      { to: "/admin/reports", label: "Reports", icon: BarChart3, perm: "view_reports" },
      { to: "/admin/settings", label: "Settings", icon: Settings, perm: "view_reports" },
      { to: "/admin/activity", label: "Activity log", icon: History, perm: "manage_admins" },
    ],
  },
];

export type AdminCounts = {
  pending: number;
  confirmed: number;
  shipped: number;
  payVerify: number;
  repairs: number;
  messages: number;
  lowStock: number;
};

const ZERO: AdminCounts = { pending: 0, confirmed: 0, shipped: 0, payVerify: 0, repairs: 0, messages: 0, lowStock: 0 };

/** The "things waiting for you" numbers. Refreshes every minute and when you return to the tab. */
export function useAdminCounts() {
  return useQuery({
    queryKey: ["admin", "counts"],
    refetchInterval: 60_000,
    queryFn: async (): Promise<AdminCounts> => {
      const head = { count: "exact", head: true } as const;
      const n = (r: { count: number | null }) => r.count ?? 0;
      const [pending, confirmed, shipped, payVerify, repairs, messages, lowStock] = await Promise.all([
        supabase.from("orders").select("id", head).eq("status", "pending"),
        supabase.from("orders").select("id", head).eq("status", "confirmed"),
        supabase.from("orders").select("id", head).eq("status", "shipped"),
        supabase.from("orders").select("id", head).eq("payment_status", "unpaid").not("payment_reported_at", "is", null).neq("status", "cancelled"),
        supabase.from("repair_requests").select("id", head).eq("status", "submitted"),
        supabase.from("contact_messages").select("id", head).eq("is_handled", false),
        supabase.from("products").select("id", head).eq("status", "active").eq("fulfilment_type", "own_stock").lte("stock_quantity", 3),
      ]);
      return {
        pending: n(pending), confirmed: n(confirmed), shipped: n(shipped), payVerify: n(payVerify),
        repairs: n(repairs), messages: n(messages), lowStock: n(lowStock),
      };
    },
  });
}

function Badge({ value }: { value: number }) {
  if (!value) return null;
  return (
    <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-5 text-primary-foreground">
      {value > 99 ? "99+" : value}
    </span>
  );
}

function useVisibleGroups() {
  const { can } = useAuth();
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !i.perm || can(i.perm)) })).filter((g) => g.items.length > 0);
}

/** Desktop: grouped sidebar. */
export function AdminSidebar() {
  const groups = useVisibleGroups();
  const counts = useAdminCounts().data ?? ZERO;
  return (
    <nav aria-label="Admin sections" className="hidden space-y-5 lg:block">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{g.title}</p>
          <div className="flex flex-col gap-0.5">
            {g.items.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: n.to === "/admin" }}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted"
                activeProps={{ className: "bg-secondary font-medium text-secondary-foreground" }}
              >
                <n.icon className="h-4 w-4" />
                {n.label}
                {n.badge ? <Badge value={counts[n.badge]} /> : null}
              </Link>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

/** Phone and tablet: app-style tab bar with a "More" sheet for everything else. */
export function AdminBottomBar() {
  const { can } = useAuth();
  const groups = useVisibleGroups();
  const counts = useAdminCounts().data ?? ZERO;
  const [more, setMore] = useState(false);

  const tab =
    "relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground";
  const active = { className: "text-primary font-semibold" };
  const dot = (v: number) =>
    v > 0 ? (
      <span className="absolute right-[calc(50%-1.4rem)] top-1 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground">
        {v > 99 ? "99+" : v}
      </span>
    ) : null;

  return (
    <>
      <nav aria-label="Admin quick tabs" className="fixed inset-x-0 bottom-0 z-50 flex border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <Link to="/admin" activeOptions={{ exact: true }} className={tab} activeProps={active}>
          <LayoutDashboard className="size-5" />Home
        </Link>
        {can("manage_orders") && (
          <Link to="/admin/orders" className={tab} activeProps={active}>
            <ShoppingBag className="size-5" />Orders{dot(counts.pending)}
          </Link>
        )}
        {can("manage_products") && (
          <Link to="/admin/products" className={tab} activeProps={active}>
            <Package className="size-5" />Products
          </Link>
        )}
        <button type="button" onClick={() => setMore(true)} className={tab} aria-haspopup="dialog">
          <MoreHorizontal className="size-5" />More{dot(counts.repairs + counts.messages)}
        </button>
      </nav>

      {more && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="All admin sections">
          <button type="button" aria-label="Close menu" onClick={() => setMore(false)} className="absolute inset-0 bg-black/40" />
          <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-auto rounded-t-3xl bg-background p-4 pb-8 shadow-xl animate-in slide-in-from-bottom-8">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-lg font-bold">All sections</p>
              <button type="button" onClick={() => setMore(false)} aria-label="Close" className="rounded-full p-2 hover:bg-muted">
                <X className="size-5" />
              </button>
            </div>
            {groups.map((g) => (
              <div key={g.title} className="mb-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{g.title}</p>
                <div className="grid grid-cols-3 gap-2">
                  {g.items.map((n) => (
                    <Link
                      key={n.to}
                      to={n.to}
                      onClick={() => setMore(false)}
                      className="relative flex flex-col items-center gap-1.5 rounded-2xl border bg-card px-1 py-3 text-center text-xs font-medium"
                    >
                      <n.icon className="size-5 text-primary" />
                      {n.label}
                      {n.badge && counts[n.badge] > 0 ? (
                        <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground">
                          {counts[n.badge]}
                        </span>
                      ) : null}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            <Link to="/" onClick={() => setMore(false)} className="block rounded-xl border px-4 py-3 text-center text-sm font-medium">
              View the shop
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
