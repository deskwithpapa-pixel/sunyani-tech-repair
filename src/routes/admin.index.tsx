import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatGHS } from "@/lib/site";
import { STATUS_LABEL } from "@/lib/orders";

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

function Dashboard() {
  const [days, setDays] = useState<number>(7);
  const stats = useQuery({
    queryKey: ["admin", "dashboard", days],
    queryFn: async () => {
      const from = since(days);
      const [orders, low, repairs, msgs] = await Promise.all([
        supabase.from("orders").select("id, order_number, total, status, payment_status, contact_name, created_at").gte("created_at", from).order("created_at", { ascending: false }).limit(1000),
        supabase.from("products").select("id, name, stock_quantity").eq("status", "active").eq("fulfilment_type", "own_stock").lte("stock_quantity", 3).order("stock_quantity").limit(10),
        supabase.from("repair_requests").select("id", { count: "exact", head: true }).eq("status", "submitted"),
        supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("is_handled", false),
      ]);
      const list = orders.data ?? [];
      const valid = list.filter((o) => o.status !== "cancelled");
      const revenue = valid.filter((o) => o.payment_status === "paid" || o.status === "delivered").reduce((s, o) => s + Number(o.total), 0);
      return {
        revenue, count: valid.length, aov: valid.length ? valid.reduce((s, o) => s + Number(o.total), 0) / valid.length : 0,
        pending: list.filter((o) => o.status === "pending").length,
        recent: list.slice(0, 8), low: low.data ?? [], repairs: repairs.count ?? 0, msgs: msgs.count ?? 0,
      };
    },
  });
  const s = stats.data;
  const cards = [
    { label: "Revenue (paid / delivered)", value: s ? formatGHS(s.revenue) : "…" },
    { label: "Orders", value: s?.count ?? "…" },
    { label: "Average order", value: s ? formatGHS(s.aov) : "…" },
    { label: "Pending orders", value: s?.pending ?? "…" },
    { label: "New repair requests", value: s?.repairs ?? "…" },
    { label: "Unread messages", value: s?.msgs ?? "…" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">Dashboard</h1>
        <div className="flex gap-1 rounded-full bg-muted p-1">
          {RANGES.map((r) => (
            <button key={r.id} onClick={() => setDays(r.id)} className={`rounded-full px-3 py-1 text-sm ${days === r.id ? "bg-background shadow-sm font-medium" : ""}`}>{r.label}</button>
          ))}
        </div>
      </div>
      {stats.isError && <p role="alert" className="text-sm text-destructive">Could not load the dashboard.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border bg-card p-5 shadow-sm">
            <p className="font-display text-2xl font-bold">{c.value}</p>
            <p className="text-sm text-muted-foreground">{c.label}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border bg-card p-5">
          <div className="flex justify-between"><h2 className="font-semibold">Recent orders</h2><Link to="/admin/orders" className="text-sm text-primary">All orders</Link></div>
          {s && s.recent.length === 0 && <p className="mt-3 text-sm text-muted-foreground">No orders in this period.</p>}
          <ul className="mt-3 divide-y text-sm">
            {s?.recent.map((o) => (
              <li key={o.id} className="flex justify-between py-2"><span><span className="font-mono">{o.order_number}</span> · {o.contact_name}</span><span>{STATUS_LABEL[o.status]} · {formatGHS(Number(o.total))}</span></li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <div className="flex justify-between"><h2 className="font-semibold">Low stock (3 or fewer)</h2><Link to="/admin/inventory" className="text-sm text-primary">Inventory</Link></div>
          {s && s.low.length === 0 && <p className="mt-3 text-sm text-muted-foreground">All stock levels are healthy.</p>}
          <ul className="mt-3 divide-y text-sm">
            {s?.low.map((p) => <li key={p.id} className="flex justify-between py-2"><span>{p.name}</span><span className={p.stock_quantity === 0 ? "text-destructive font-medium" : ""}>{p.stock_quantity} left</span></li>)}
          </ul>
        </section>
      </div>
    </div>
  );
}
