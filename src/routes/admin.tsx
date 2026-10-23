import { useState } from "react";
import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { Loader2, LayoutDashboard, ShoppingBag, Package, Boxes, Users, Tags, Wrench, Star, Mail, BarChart3, History, Search, Settings, Upload } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL, type Permission } from "@/lib/permissions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin — iAURA Mobile" },
      { name: "description", content: "iAURA Mobile staff area for products, orders and requests." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Admin — iAURA Mobile" },
      { property: "og:description", content: "Staff area." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminLayout,
});

const NAV: { to: string; label: string; icon: typeof Package; perm?: Permission }[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag, perm: "manage_orders" },
  { to: "/admin/products", label: "Products", icon: Package, perm: "manage_products" },
  { to: "/admin/bulk-import", label: "Bulk import", icon: Upload, perm: "manage_products" },
  { to: "/admin/inventory", label: "Inventory", icon: Boxes, perm: "manage_inventory" },
  { to: "/admin/customers", label: "Customers", icon: Users, perm: "manage_customers" },
  { to: "/admin/categories", label: "Categories", icon: Tags, perm: "manage_products" },
  { to: "/admin/repairs", label: "Repairs & trade-ins", icon: Wrench, perm: "manage_repairs" },
  { to: "/admin/reviews", label: "Reviews", icon: Star, perm: "manage_reviews" },
  { to: "/admin/messages", label: "Messages", icon: Mail, perm: "manage_messages" },
  { to: "/admin/reports", label: "Reports", icon: BarChart3, perm: "view_reports" },
  { to: "/admin/activity", label: "Activity log", icon: History, perm: "view_reports" },
  { to: "/admin/settings", label: "Settings", icon: Settings, perm: "view_reports" },
];

function AdminLayout() {
  const { user, loading, isAdmin, role, can } = useAuth();
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  if (loading) return <div className="flex justify-center py-24"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (!user) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Staff sign in</h1>
        <p className="mt-2 text-muted-foreground">Sign in with your staff account to manage the store.</p>
        <Button asChild className="mt-6"><Link to="/login">Sign in</Link></Button>
      </section>
    );
  }
  if (!isAdmin) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">No admin access</h1>
        <p className="mt-2 text-muted-foreground">Your account ({user.email}) doesn't have staff access. Ask the store owner to grant it.</p>
        <Button asChild variant="outline" className="mt-6"><Link to="/">Back to home</Link></Button>
      </section>
    );
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 lg:flex-row">
      <aside className="lg:w-56 lg:shrink-0">
        <p className="font-display text-xl font-bold">Store admin</p>
        {role && <p className="text-xs text-muted-foreground">{ROLE_LABEL[role]}</p>}
        <nav aria-label="Admin sections" className="mt-4 flex gap-1 overflow-x-auto lg:flex-col">
          {NAV.filter((n) => !n.perm || can(n.perm)).map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === "/admin" }}
              className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted"
              activeProps={{ className: "bg-secondary text-secondary-foreground font-medium" }}>
              <n.icon className="h-4 w-4" />{n.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <form className="mb-6 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (q.trim()) navigate({ to: "/admin/search", search: { q: q.trim() } }); }}>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search admin"
              placeholder="Search orders, products, customers, tracking codes…"
              className="h-9 w-full rounded-md border bg-background pl-9 pr-3 text-sm" />
          </div>
          <Button type="submit" size="sm">Search</Button>
        </form>
        <Outlet />
      </main>
    </div>
  );
}
