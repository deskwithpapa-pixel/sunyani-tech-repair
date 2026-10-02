import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { formatGHS, whatsappLink } from "@/lib/site";
import { STATUS_LABEL } from "@/lib/orders";

type OrderStatus = Database["public"]["Enums"]["order_status"];
type PayStatus = Database["public"]["Enums"]["payment_status"];
const STATUSES: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
const PAY: PayStatus[] = ["unpaid", "paid", "refunded", "failed"];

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
    onError: (e: Error) => toast.error(e.message),
  });

  const list = (orders.data ?? []).filter((o) => filter === "all" || o.status === filter);
  const sel = "h-9 rounded-md border bg-background px-2 text-sm";

  return (
    <div className="space-y-4">
      <select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className={sel}>
        <option value="all">All orders</option>
        {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
      </select>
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
            </div>
            <div className="flex gap-2">
              <select aria-label="Order status" value={o.status} onChange={(e) => update.mutate({ id: o.id, patch: { status: e.target.value as OrderStatus } })} className={sel}>
                {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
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
