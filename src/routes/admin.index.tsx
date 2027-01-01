import { useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Boxes, CheckCircle2, CreditCard, Mail, PackageCheck, Plus, ShoppingBag, Truck, Wrench } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { useAdminCounts } from "@/components/admin/AdminNav";
import { LaunchChecklist } from "@/components/admin/LaunchChecklist";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/permissions";
import { STATUS_LABEL } from "@/lib/orders";
import { formatGHS } from "@/lib/site";

export const Route = createFileRoute("/admin/")({ component: Dashboard });

const RANGES = [
  { id: 1, label: "Today" },
  { id: 7, label: "7 days" },
  { id: 30, label: "30 days" },
] as const;

function since(days: number) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (days - 1));
  return d.toISOString();
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function TodoCard({ to, search, icon, count, label, hint }: { to: string; search?: Record<string, string>; icon: ReactNode; count: number | undefined; label: string; hint: string }) {
  const hot = (count ?? 0) > 0;
  return (
    <Link
      to={to}
      {...(search ? { search } : {})}
      className={`group flex items-center gap-3 rounded-2xl border p-4 transition-shadow hover:shadow-md ${hot ? "border-primary/40 bg-primary/5" : "bg-card"}`}
    >
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${hot ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{icon}</span>
      <span className="min-w-0">
        <span className="block font-display text-2xl font-bold leading-none">{count ?? "…"}</span>
        <span className="mt-1 block truncate text-sm font-medium">{label}</span>
        <span className="block truncate text-xs text-muted-foreground">{hot ? hint : "All clear"}</span>
      </span>
    </Link>
  );
}

function Dashboard() {
  const { can, role } = useAuth();
  const [days, setDays] = useState<number>(7);
  const counts = useAdminCounts().data;

  const stats = useQuery({
    queryKey: ["admin", "dashboard", days],
    enabled: can("view_reports") || can("manage_orders"),
    queryFn: async () => {
      const from = since(days);
      const [orders, low] = await Promise.all([
        supabase.from("orders").select("id, order_number, total, status, payment_status, contact_name, created_at").gte("created_at", from).order("created_at", { ascending: false }).limit(1000),
        supabase.from("products").select("id, name, stock_quantity").eq("status", "active").eq("fulfilment_type", "own_stock").lte("stock_quantity", 3).order("stock_quantity").limit(8),
      ]);
      const list = orders.data ?? [];
      const valid = list.filter((o) => o.status !== "cancelled");
      const revenue = valid.filter((o) => o.payment_status === "paid" || o.status === "delivered").reduce((s, o) => s + Number(o.total), 0);
      return {
        revenue,
        count: valid.length,
        aov: valid.length ? valid.reduce((s, o) => s + Number(o.total), 0) / valid.length : 0,
        recent: list.slice(0, 6),
        low: low.data ?? [],
      };
    },
  });
  const s = stats.data;
  const totalTodo = counts ? counts.pending + counts.confirmed + counts.payVerify + counts.repairs + counts.messages : undefined;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold">{greeting()} 👋</h1>
        <p className="text-sm text-muted-foreground">
          {totalTodo === undefined ? "Checking your store…" : totalTodo === 0 ? "Nothing is waiting for you right now." : `${totalTodo} thing${totalTodo === 1 ? "" : "s"} waiting for you.`}
          {role ? ` · ${ROLE_LABEL[role]}` : ""}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {can("manage_products") && (
          <Link to="/admin/products" search={{ new: 1 }} className="col-span-2 flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-4 sm:col-span-1 font-semibold text-primary-foreground shadow-sm hover:opacity-95">
            <Plus className="size-5" />Add a product
          </Link>
        )}
        {can("manage_orders") && (
          <Link to="/admin/orders" className="flex items-center justify-center gap-2 rounded-2xl border bg-card px-4 py-4 font-semibold hover:bg-muted">
            <ShoppingBag className="size-5 text-primary" />All orders
          </Link>
        )}
        <Link to="/" className="flex items-center justify-center gap-2 rounded-2xl border bg-card px-4 py-4 font-semibold hover:bg-muted">
          <CheckCircle2 className="size-5 text-primary" />View the shop
        </Link>
      </div>

      {can("manage_products") && <LaunchChecklist />}

      <section aria-label="Needs your attention">
        <h2 className="mb-3 font-semibold">Needs your attention</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {can("manage_orders") && <TodoCard to="/admin/orders" search={{ status: "pending" }} icon={<ShoppingBag className="size-5" />} count={counts?.pending} label="Orders to confirm" hint="New orders waiting" />}
          {can("manage_orders") && <TodoCard to="/admin/orders" search={{ pay: "unpaid" }} icon={<CreditCard className="size-5" />} count={counts?.payVerify} label="Payments to check" hint="Customer says they paid" />}
          {can("manage_orders") && <TodoCard to="/admin/orders" search={{ status: "confirmed" }} icon={<PackageCheck className="size-5" />} count={counts?.confirmed} label="Ready to pack" hint="Confirmed, not packed yet" />}
          {can("manage_orders") && <TodoCard to="/admin/orders" search={{ status: "shipped" }} icon={<Truck className="size-5" />} count={counts?.shipped} label="On the way" hint="Follow up until delivered" />}
          {can("manage_repairs") && <TodoCard to="/admin/repairs" icon={<Wrench className="size-5" />} count={counts?.repairs} label="New repair requests" hint="Waiting for a reply" />}
          {can("manage_messages") && <TodoCard to="/admin/messages" icon={<Mail className="size-5" />} count={counts?.messages} label="Unread messages" hint="Customers are waiting" />}
          {can("manage_inventory") && <TodoCard to="/admin/inventory" icon={<Boxes className="size-5" />} count={counts?.lowStock} label="Low stock" hint="3 or fewer left" />}
        </div>
      </section>

      {(can("view_reports") || can("manage_orders")) && (
        <section aria-label="Sales">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">Sales</h2>
            <div className="flex gap-1 rounded-full bg-muted p-1">
              {RANGES.map((r) => (
                <button key={r.id} type="button" onClick={() => setDays(r.id)} className={`rounded-full px-3 py-1 text-sm ${days === r.id ? "bg-background font-medium shadow-sm" : ""}`}>{r.label}</button>
              ))}
            </div>
          </div>
          {stats.isError && <p role="alert" className="text-sm text-destructive">Could not load sales.</p>}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Paid / delivered", value: s ? formatGHS(s.revenue) : "…" },
              { label: "Orders", value: s?.count ?? "…" },
              { label: "Average order", value: s ? formatGHS(s.aov) : "…" },
            ].map((c) => (
              <div key={c.label} className="rounded-2xl border bg-card p-3 sm:p-5">
                <p className="font-display text-lg font-bold sm:text-2xl">{c.value}</p>
                <p className="text-xs text-muted-foreground sm:text-sm">{c.label}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border bg-card p-5">
              <div className="flex justify-between"><h3 className="font-semibold">Recent orders</h3><Link to="/admin/orders" className="text-sm text-primary">All orders</Link></div>
              {s && s.recent.length === 0 && <p className="mt-3 text-sm text-muted-foreground">No orders in this period yet.</p>}
              <ul className="mt-3 divide-y text-sm">
                {s?.recent.map((o) => (
                  <li key={o.id} className="flex justify-between gap-3 py-2"><span className="min-w-0 truncate"><span className="font-mono">{o.order_number}</span> · {o.contact_name}</span><span className="shrink-0">{STATUS_LABEL[o.status]} · {formatGHS(Number(o.total))}</span></li>
                ))}
              </ul>
            </section>
            {can("manage_inventory") && (
              <section className="rounded-2xl border bg-card p-5">
                <div className="flex justify-between"><h3 className="font-semibold">Running low</h3><Link to="/admin/inventory" className="text-sm text-primary">Inventory</Link></div>
                {s && s.low.length === 0 && <p className="mt-3 text-sm text-muted-foreground">All stock levels are healthy.</p>}
                <ul className="mt-3 divide-y text-sm">
                  {s?.low.map((p) => <li key={p.id} className="flex justify-between gap-3 py-2"><span className="min-w-0 truncate">{p.name}</span><span className={p.stock_quantity === 0 ? "font-medium text-destructive" : ""}>{p.stock_quantity} left</span></li>)}
                </ul>
              </section>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
