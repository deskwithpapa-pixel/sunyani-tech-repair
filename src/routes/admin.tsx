import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Package, ShoppingBag, Wrench, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { AdminProducts } from "@/components/admin/AdminProducts";
import { AdminOrders } from "@/components/admin/AdminOrders";
import { AdminRequests, AdminMessages } from "@/components/admin/AdminRequests";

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
  component: AdminPage,
});

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "products", label: "Products" },
  { id: "orders", label: "Orders" },
  { id: "requests", label: "Requests" },
  { id: "messages", label: "Messages" },
] as const;
type Tab = (typeof TABS)[number]["id"];

async function count(table: "products" | "orders" | "repair_requests" | "contact_messages", f?: (q: any) => any) {
  let q = supabase.from(table).select("id", { count: "exact", head: true });
  if (f) q = f(q);
  const { count: c, error } = await q;
  if (error) throw error;
  return c ?? 0;
}

function Overview({ go }: { go: (t: Tab) => void }) {
  const stats = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const [products, lowStock, pending, repairs, messages] = await Promise.all([
        count("products", (q) => q.eq("status", "active")),
        count("products", (q) => q.eq("status", "active").lte("stock_quantity", 3)),
        count("orders", (q) => q.eq("status", "pending")),
        count("repair_requests", (q) => q.eq("status", "submitted")),
        count("contact_messages", (q) => q.eq("is_handled", false)),
      ]);
      return { products, lowStock, pending, repairs, messages };
    },
  });
  const cards: { label: string; value: number | undefined; icon: typeof Package; tab: Tab }[] = [
    { label: "Active products", value: stats.data?.products, icon: Package, tab: "products" },
    { label: "Low stock (≤3)", value: stats.data?.lowStock, icon: Package, tab: "products" },
    { label: "Pending orders", value: stats.data?.pending, icon: ShoppingBag, tab: "orders" },
    { label: "New repair requests", value: stats.data?.repairs, icon: Wrench, tab: "requests" },
    { label: "Unread messages", value: stats.data?.messages, icon: Mail, tab: "messages" },
  ];
  if (stats.isError) return <p role="alert" className="text-sm text-destructive">Could not load the overview.</p>;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((c) => (
        <button key={c.label} onClick={() => go(c.tab)} className="rounded-2xl border bg-card p-5 text-left shadow-sm transition hover:border-primary">
          <c.icon className="h-5 w-5 text-primary" />
          <p className="mt-3 font-display text-3xl font-bold">{c.value ?? "…"}</p>
          <p className="text-sm text-muted-foreground">{c.label}</p>
        </button>
      ))}
    </div>
  );
}

function AdminPage() {
  const { user, loading, isAdmin } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");

  if (loading) return <div className="flex justify-center py-24"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (!user) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Staff sign in</h1>
        <p className="mt-2 text-muted-foreground">Sign in with your admin account to manage the store.</p>
        <Button asChild className="mt-6"><Link to="/login">Sign in</Link></Button>
      </section>
    );
  }
  if (!isAdmin) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">No admin access</h1>
        <p className="mt-2 text-muted-foreground">Your account ({user.email}) isn't an admin. Ask the store owner to grant access.</p>
        <Button asChild variant="outline" className="mt-6"><Link to="/">Back to home</Link></Button>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">Store admin</h1>
      <nav className="mt-6 flex flex-wrap gap-2 border-b pb-3" aria-label="Admin sections">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === t.id ? "bg-secondary text-secondary-foreground" : "hover:bg-muted"}`}>{t.label}</button>
        ))}
      </nav>
      <div className="mt-6">
        {tab === "overview" && <Overview go={setTab} />}
        {tab === "products" && <AdminProducts />}
        {tab === "orders" && <AdminOrders />}
        {tab === "requests" && <AdminRequests />}
        {tab === "messages" && <AdminMessages />}
      </div>
    </section>
  );
}
