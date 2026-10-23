import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { formatGHS } from "@/lib/site";
import { STATUS_LABEL } from "@/lib/orders";

export const Route = createFileRoute("/admin/customers")({
  component: () => (
    <AdminGuard permission="manage_customers" title="Customers">
      <Customers />
    </AdminGuard>
  ),
});

function Customers() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const data = useQuery({
    queryKey: ["admin", "customers"],
    queryFn: async () => {
      const [p, o] = await Promise.all([
        supabase.from("profiles").select("id, full_name, email, phone, created_at").order("created_at", { ascending: false }).limit(1000),
        supabase.from("orders").select("id, user_id, order_number, total, status, created_at").order("created_at", { ascending: false }).limit(1000),
      ]);
      if (p.error) throw p.error;
      const orders = o.data ?? [];
      return (p.data ?? []).map((c) => {
        const mine = orders.filter((x) => x.user_id === c.id);
        return { ...c, orders: mine, spent: mine.filter((x) => x.status !== "cancelled").reduce((s, x) => s + Number(x.total), 0) };
      });
    },
  });
  const term = q.toLowerCase();
  const list = (data.data ?? []).filter((c) => !term || [c.full_name, c.email, c.phone].some((v) => v?.toLowerCase().includes(term)));

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold">Customers</h1>
      <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" placeholder="Search by name, email or phone" className="h-9 w-full max-w-sm rounded-md border bg-background px-3 text-sm" />
      {data.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-muted" />}
      {data.isError && <p role="alert" className="text-sm text-destructive">Could not load customers.</p>}
      {data.data && list.length === 0 && <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">No customers found.</p>}
      <div className="divide-y rounded-2xl border bg-card">
        {list.map((c) => (
          <div key={c.id} className="p-4 text-sm">
            <button className="flex w-full flex-wrap items-center justify-between gap-2 text-left" onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}>
              <div><p className="font-medium">{c.full_name || "No name"}</p><p className="text-xs text-muted-foreground">{c.email} {c.phone && `· ${c.phone}`} · joined {new Date(c.created_at).toLocaleDateString("en-GH")}</p></div>
              <p className="text-right">{c.orders.length} orders · <span className="font-semibold">{formatGHS(c.spent)}</span></p>
            </button>
            {open === c.id && (
              <ul className="mt-3 space-y-1 rounded-lg bg-muted p-3">
                {c.orders.length === 0 && <li className="text-muted-foreground">No orders yet.</li>}
                {c.orders.map((o) => <li key={o.id} className="flex justify-between"><span className="font-mono">{o.order_number}</span><span>{STATUS_LABEL[o.status]} · {formatGHS(Number(o.total))}</span></li>)}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
