import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatGHS } from "@/lib/site";

export const Route = createFileRoute("/admin/search")({
  validateSearch: (s: Record<string, unknown>) => ({ q: typeof s["q"] === "string" ? (s["q"] as string).slice(0, 80) : "" }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const term = q.replace(/[%,()]/g, " ").trim();
  const res = useQuery({
    queryKey: ["admin", "search", term],
    enabled: term.length > 0,
    queryFn: async () => {
      const like = `%${term}%`;
      const [o, p, c, r, t, s] = await Promise.all([
        supabase.from("orders").select("id, order_number, contact_name, total").or(`order_number.ilike.${like},contact_name.ilike.${like},contact_phone.ilike.${like}`).limit(10),
        supabase.from("products").select("id, name, sku").or(`name.ilike.${like},sku.ilike.${like}`).limit(10),
        supabase.from("profiles").select("id, full_name, email, phone").or(`full_name.ilike.${like},email.ilike.${like},phone.ilike.${like}`).limit(10),
        supabase.from("repair_requests").select("id, tracking_code, customer_name").or(`tracking_code.ilike.${like},customer_name.ilike.${like},phone.ilike.${like}`).limit(10),
        supabase.from("trade_in_requests").select("id, tracking_code, customer_name").or(`tracking_code.ilike.${like},customer_name.ilike.${like}`).limit(10),
        supabase.from("sell_requests").select("id, tracking_code, customer_name").or(`tracking_code.ilike.${like},customer_name.ilike.${like}`).limit(10),
      ]);
      return { orders: o.data ?? [], products: p.data ?? [], customers: c.data ?? [], requests: [...(r.data ?? []), ...(t.data ?? []), ...(s.data ?? [])] };
    },
  });
  const d = res.data;
  const empty = d && !d.orders.length && !d.products.length && !d.customers.length && !d.requests.length;
  const Group = ({ title, to, children }: { title: string; to: string; children: React.ReactNode }) => (
    <section className="rounded-2xl border bg-card p-4"><div className="flex justify-between"><h2 className="font-semibold">{title}</h2><Link to={to} className="text-sm text-primary">Open</Link></div><ul className="mt-2 divide-y text-sm">{children}</ul></section>
  );
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold">Results for “{q}”</h1>
      {res.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-muted" />}
      {empty && <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">Nothing matched.</p>}
      {d?.orders.length ? <Group title="Orders" to="/admin/orders">{d.orders.map((x) => <li key={x.id} className="flex justify-between py-2"><span className="font-mono">{x.order_number}</span><span>{x.contact_name} · {formatGHS(Number(x.total))}</span></li>)}</Group> : null}
      {d?.products.length ? <Group title="Products" to="/admin/products">{d.products.map((x) => <li key={x.id} className="py-2">{x.name} <span className="text-muted-foreground">{x.sku}</span></li>)}</Group> : null}
      {d?.customers.length ? <Group title="Customers" to="/admin/customers">{d.customers.map((x) => <li key={x.id} className="py-2">{x.full_name || "No name"} <span className="text-muted-foreground">{x.email} {x.phone}</span></li>)}</Group> : null}
      {d?.requests.length ? <Group title="Repairs & requests" to="/admin/repairs">{d.requests.map((x) => <li key={x.id} className="py-2"><span className="font-mono">{x.tracking_code}</span> · {x.customer_name}</li>)}</Group> : null}
    </div>
  );
}
