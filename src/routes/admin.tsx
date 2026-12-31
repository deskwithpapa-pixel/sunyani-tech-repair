import { useState } from "react";
import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { Loader2, Search } from "lucide-react";
import { AdminBottomBar, AdminSidebar } from "@/components/admin/AdminNav";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/permissions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin — iAura" },
      { name: "description", content: "iAura staff area for products, orders and requests." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Admin — iAura" },
      { property: "og:description", content: "Staff area." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const { user, loading, isAdmin, role } = useAuth();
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
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 pb-24 lg:flex-row lg:py-8 lg:pb-8">
      <aside className="hidden lg:block lg:w-56 lg:shrink-0">
        <p className="font-display text-xl font-bold">Store admin</p>
        {role && <p className="text-xs text-muted-foreground">{ROLE_LABEL[role]}</p>}
        <div className="mt-4"><AdminSidebar /></div>
      </aside>
      <AdminBottomBar />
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
