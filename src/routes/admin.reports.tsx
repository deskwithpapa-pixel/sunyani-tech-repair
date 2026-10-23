import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { formatGHS } from "@/lib/site";
import { STATUS_LABEL } from "@/lib/orders";

export const Route = createFileRoute("/admin/reports")({
  component: () => (
    <AdminGuard permission="view_reports" title="Reports">
      <Reports />
    </AdminGuard>
  ),
});

function Reports() {
  const [days, setDays] = useState(30);
  const r = useQuery({
    queryKey: ["admin", "reports", days],
    queryFn: async () => {
      const from = new Date(Date.now() - days * 864e5).toISOString();
      const { data, error } = await supabase.from("orders").select("id, total, status, created_at, order_items(product_name, quantity, line_total)").gte("created_at", from).limit(1000);
      if (error) throw error;
      const byDay = new Map<string, number>();
      const byStatus = new Map<string, number>();
      const byProduct = new Map<string, { qty: number; rev: number }>();
      for (const o of data) {
        byStatus.set(o.status, (byStatus.get(o.status) ?? 0) + 1);
        if (o.status === "cancelled") continue;
        const d = o.created_at.slice(0, 10);
        byDay.set(d, (byDay.get(d) ?? 0) + Number(o.total));
        for (const i of o.order_items) {
          const p = byProduct.get(i.product_name) ?? { qty: 0, rev: 0 };
          p.qty += i.quantity; p.rev += Number(i.line_total);
          byProduct.set(i.product_name, p);
        }
      }
      return {
        days: [...byDay.entries()].sort(),
        statuses: [...byStatus.entries()],
        products: [...byProduct.entries()].sort((a, b) => b[1].rev - a[1].rev).slice(0, 10),
      };
    },
  });
  const max = Math.max(1, ...(r.data?.days.map((d) => d[1]) ?? [1]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Reports</h1>
        <select aria-label="Period" value={days} onChange={(e) => setDays(Number(e.target.value))} className="h-9 rounded-md border bg-background px-2 text-sm">
          <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
        </select>
      </div>
      {r.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-muted" />}
      {r.isError && <p role="alert" className="text-sm text-destructive">Could not load reports.</p>}
      {r.data && (
        <>
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="font-semibold">Sales by day</h2>
            {r.data.days.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No sales in this period.</p> : (
              <ul className="mt-3 space-y-1 text-sm">
                {r.data.days.map(([d, v]) => (
                  <li key={d} className="flex items-center gap-3"><span className="w-24 font-mono text-xs">{d}</span>
                    <span className="h-3 rounded bg-primary" style={{ width: `${(v / max) * 60}%` }} /><span>{formatGHS(v)}</span></li>
                ))}
              </ul>
            )}
          </section>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border bg-card p-5">
              <h2 className="font-semibold">Top products</h2>
              {r.data.products.length === 0 && <p className="mt-3 text-sm text-muted-foreground">No products sold yet.</p>}
              <ul className="mt-3 divide-y text-sm">{r.data.products.map(([n, p]) => <li key={n} className="flex justify-between py-2"><span>{n}</span><span>{p.qty} sold · {formatGHS(p.rev)}</span></li>)}</ul>
            </section>
            <section className="rounded-2xl border bg-card p-5">
              <h2 className="font-semibold">Orders by status</h2>
              {r.data.statuses.length === 0 && <p className="mt-3 text-sm text-muted-foreground">No orders yet.</p>}
              <ul className="mt-3 divide-y text-sm">{r.data.statuses.map(([s, c]) => <li key={s} className="flex justify-between py-2"><span>{STATUS_LABEL[s]}</span><span>{c}</span></li>)}</ul>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
