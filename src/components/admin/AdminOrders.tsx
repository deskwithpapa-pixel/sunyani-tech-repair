import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { adminErrorMessage } from "@/lib/permissions";
import { formatGHS, whatsappLink } from "@/lib/site";
import { STATUS_LABEL } from "@/lib/orders";
import { Button } from "@/components/ui/button";

type OrderStatus = Database["public"]["Enums"]["order_status"];
type PayStatus = Database["public"]["Enums"]["payment_status"];
const STATUSES: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
const PAY: PayStatus[] = ["unpaid", "paid", "refunded", "failed"];
// Mirrors the database's order-status guard; the database rejects anything else.
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "processing", "cancelled"],
  confirmed: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "delivered", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function AdminOrders() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const orders = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*, order_items(id, product_name, quantity, line_total)").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data;
    },
  });
  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: { status?: OrderStatus; payment_status?: PayStatus } }) => {
      const { error } = await supabase.from("orders").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Order updated"); qc.invalidateQueries({ queryKey: ["admin", "orders"] }); },
    onError: (e: Error) => toast.error(adminErrorMessage(e)),
  });

  const [q, setQ] = useState("");
  const [pay, setPay] = useState<"all" | PayStatus>("all");
  const term = q.toLowerCase().trim();
  const list = (orders.data ?? []).filter((o) =>
    (filter === "all" || o.status === filter) && (pay === "all" || o.payment_status === pay) &&
    (!term || [o.order_number, o.contact_name, o.contact_phone].some((v) => v?.toLowerCase().includes(term))));
  const sel = "h-9 rounded-md border bg-background px-2 text-sm";
  const setStatus = (id: string, num: string, s: OrderStatus) => {
    if (s === "cancelled" && !window.confirm(`Cancel order ${num}? Its items will go back into stock. This can't be undone.`)) return;
    update.mutate({ id, patch: { status: s } });
  };
  const markPaid = (id: string, num: string) => {
    if (!window.confirm(`Mark payment for ${num} as verified? Only do this after confirming the Mobile Money transfer.`)) return;
    update.mutate({ id, patch: { payment_status: "paid" } });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search orders" placeholder="Order number, name or phone" className="h-9 flex-1 min-w-48 rounded-md border bg-background px-3 text-sm" />
        <select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className={sel}>
          <option value="all">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <select aria-label="Filter by payment" value={pay} onChange={(e) => setPay(e.target.value as typeof pay)} className={sel}>
          <option value="all">All payments</option>
          {PAY.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {orders.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-muted" />}
      {orders.isError && <p role="alert" className="text-sm text-destructive">Could not load orders.</p>}
      {orders.data && list.length === 0 && <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">No orders yet.</p>}
      {list.map((o) => (
        <article key={o.id} className="rounded-2xl border bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono font-bold">{o.order_number}</p>
              <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString("en-GH")} · {o.delivery_method} · {o.payment_method === "momo" ? "Mobile Money" : "Cash"}</p>
              <p className="mt-1 text-sm">{o.contact_name} · <a className="underline" href={whatsappLink(`Hello ${o.contact_name}, about your iAURA order ${o.order_number}:`).replace(/wa\.me\/\d+/, `wa.me/${(o.contact_phone ?? "").replace(/^0/, "233").replace(/\D/g, "")}`)} target="_blank" rel="noreferrer">{o.contact_phone}</a></p>
              {o.delivery_method !== "pickup" && <p className="text-xs text-muted-foreground">{[o.area, o.city, o.region].filter(Boolean).join(", ")} · Landmark: {o.landmark}</p>}
              {o.notes && <p className="text-xs">Note: {o.notes}</p>}
              {o.payment_reported_at && (
                <p className={`mt-1 text-xs font-semibold ${o.payment_status === "paid" ? "text-primary" : "text-amber-700"}`}>
                  {o.payment_status === "paid" ? "Payment verified" : "Customer reported payment"} · {new Date(o.payment_reported_at).toLocaleString("en-GH")}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {o.payment_method === "momo" && o.payment_reported_at && o.payment_status === "unpaid" && (
                <Button type="button" size="sm" variant="outline" onClick={() => markPaid(o.id, o.order_number)}>
                  Verify payment
                </Button>
              )}
              <select aria-label="Order status" value={o.status} disabled={!NEXT[o.status].length} onChange={(e) => setStatus(o.id, o.order_number, e.target.value as OrderStatus)} className={sel}>
                {[o.status, ...NEXT[o.status]].map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
              <select aria-label="Payment status" value={o.payment_status} onChange={(e) => update.mutate({ id: o.id, patch: { payment_status: e.target.value as PayStatus } })} className={sel}>
                {PAY.map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
              </select>
            </div>
          </div>
          <ul className="mt-3 space-y-1 text-sm">
            {o.order_items.map((i) => <li key={i.id} className="flex justify-between"><span>{i.quantity} × {i.product_name}</span><span>{formatGHS(Number(i.line_total))}</span></li>)}
          </ul>
          <p className="mt-2 border-t pt-2 text-right text-sm font-bold">Total {formatGHS(Number(o.total))}</p>
        </article>
      ))}
    </div>
  );
}
