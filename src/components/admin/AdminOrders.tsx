import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { adminErrorMessage } from "@/lib/permissions";
import { formatGHS, whatsappLink } from "@/lib/site";
import { STATUS_LABEL } from "@/lib/orders";
import { PrintOrderDialog } from "@/components/admin/PrintOrderDialog";
import type { PrintableOrder } from "@/lib/printOrder";
import { Button } from "@/components/ui/button";

type OrderStatus = Database["public"]["Enums"]["order_status"];
type PayStatus = Database["public"]["Enums"]["payment_status"];
const STATUSES: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
const PAY: PayStatus[] = ["unpaid", "paid", "refunded", "failed"];
// Mirrors the database's order-status guard; the database rejects anything else.
const SUPPLIER_STATUSES = ["to_send", "sent", "confirmed", "delivered", "failed"] as const;
type SupplierStatus = (typeof SUPPLIER_STATUSES)[number];
const SUPPLIER_LABEL: Record<SupplierStatus, string> = {
  to_send: "To send to supplier",
  sent: "Sent to supplier",
  confirmed: "Supplier confirmed",
  delivered: "Delivered",
  failed: "Supplier failed",
};
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "processing", "cancelled"],
  confirmed: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "delivered", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function AdminOrders({ initialStatus, initialPay }: { initialStatus?: OrderStatus; initialPay?: "unpaid" } = {}) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"all" | OrderStatus>(initialStatus ?? "all");
  const orders = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*, order_items(id, product_name, quantity, line_total), order_supplier_items(id, order_item_id, supplier_name, supplier_phone, unit_cost, status)").order("created_at", { ascending: false }).limit(500);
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

  const supplierUpdate = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: SupplierStatus }) => {
      const now = new Date().toISOString();
      const patch: Database["public"]["Tables"]["order_supplier_items"]["Update"] = { status };
      if (status === "sent") patch.sent_at = now;
      if (status === "confirmed") patch.confirmed_at = now;
      if (status === "delivered") patch.delivered_at = now;
      const { error } = await supabase.from("order_supplier_items").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Supplier job updated"); qc.invalidateQueries({ queryKey: ["admin", "orders"] }); },
    onError: (e: Error) => toast.error(adminErrorMessage(e)),
  });

  const [q, setQ] = useState("");
  const [printOrder, setPrintOrder] = useState<PrintableOrder | null>(null);
  const [pay, setPay] = useState<"all" | PayStatus>(initialPay ?? "all");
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
      <PrintOrderDialog order={printOrder} onClose={() => setPrintOrder(null)} />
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
              <p className="mt-1 text-sm">{o.contact_name} · <a className="underline" href={whatsappLink(`Hello ${o.contact_name}, about your iAura order ${o.order_number}:`).replace(/wa\.me\/\d+/, `wa.me/${(o.contact_phone ?? "").replace(/^0/, "233").replace(/\D/g, "")}`)} target="_blank" rel="noreferrer">{o.contact_phone}</a></p>
              {o.delivery_method !== "pickup" && <p className="text-xs text-muted-foreground">{[o.area, o.city, o.region].filter(Boolean).join(", ")} · Landmark: {o.landmark}</p>}
              {o.notes && <p className="text-xs">Note: {o.notes}</p>}
              {o.payment_reported_at && (
                <p className={`mt-1 text-xs font-semibold ${o.payment_status === "paid" ? "text-primary" : "text-amber-700"}`}>
                  {o.payment_status === "paid" ? "Payment verified" : "Customer reported payment"} · {new Date(o.payment_reported_at).toLocaleString("en-GH")}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setPrintOrder(o)}>
                Print
              </Button>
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
          {o.order_supplier_items.length > 0 && (
            <div className="mt-3 space-y-2 rounded-xl border border-dashed p-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Supplier jobs (private)</p>
              {o.order_supplier_items.map((si) => {
                const item = o.order_items.find((i) => i.id === si.order_item_id);
                const qty = item?.quantity ?? 0;
                const cost = si.unit_cost == null ? null : Number(si.unit_cost) * qty;
                const profit = cost == null || !item ? null : Number(item.line_total) - cost;
                const phone = (si.supplier_phone ?? "").replace(/^0/, "233").replace(/\D/g, "");
                return (
                  <div key={si.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div>
                      <p className="font-medium">{qty} × {item?.product_name ?? "Item"}</p>
                      <p className="text-xs text-muted-foreground">
                        {si.supplier_name ?? "No supplier set"}
                        {phone && <> · <a className="underline" href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">{si.supplier_phone}</a></>}
                        {cost != null && <> · You pay {formatGHS(cost)}</>}
                        {profit != null && <> · Your margin {formatGHS(profit)}</>}
                      </p>
                    </div>
                    <select aria-label="Supplier job status" value={si.status} onChange={(e) => supplierUpdate.mutate({ id: si.id, status: e.target.value as SupplierStatus })} className={sel}>
                      {SUPPLIER_STATUSES.map((st) => <option key={st} value={st}>{SUPPLIER_LABEL[st]}</option>)}
                    </select>
                  </div>
                );
              })}
            </div>
          )}
          <p className="mt-2 border-t pt-2 text-right text-sm font-bold">Total {formatGHS(Number(o.total))}</p>
        </article>
      ))}
    </div>
  );
}
