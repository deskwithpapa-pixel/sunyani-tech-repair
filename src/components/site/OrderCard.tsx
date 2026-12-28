import { Link } from "@tanstack/react-router";
import { formatGHS } from "@/lib/site";
import { ORDER_STEPS, STATUS_LABEL, type MyOrder } from "@/lib/orders";

const DELIVERY_LABEL: Record<string, string> = { pickup: "Store pickup", sunyani: "Sunyani delivery", accra: "Accra delivery", kumasi: "Kumasi delivery", nationwide: "Nationwide dispatch" };

export function OrderCard({ order, showSteps = false }: { order: MyOrder; showSteps?: boolean }) {
  const idx = ORDER_STEPS.indexOf(order.status as (typeof ORDER_STEPS)[number]);
  return (
    <article className="rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-sm font-bold">{order.order_number}</p>
          <p className="text-xs text-muted-foreground">
            {new Date(order.created_at).toLocaleDateString("en-GH", { day: "numeric", month: "short", year: "numeric" })} · {DELIVERY_LABEL[order.delivery_method] ?? order.delivery_method} · {order.payment_method === "momo" ? "Mobile Money" : "Cash"}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${order.status === "cancelled" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}>
          {STATUS_LABEL[order.status] ?? order.status}
        </span>
      </div>
      <ul className="mt-3 space-y-1 text-sm">
        {order.order_items.map((i) => (
          <li key={i.id} className="flex justify-between gap-2"><span>{i.quantity} × {i.product_name}</span><span>{formatGHS(Number(i.line_total))}</span></li>
        ))}
      </ul>
      <div className="mt-3 flex justify-between border-t pt-3 text-sm font-bold">
        <span>Total {order.payment_status === "paid" ? "(paid)" : ""}</span><span>{formatGHS(Number(order.total))}</span>
      </div>
      {order.payment_status !== "paid" && order.status !== "cancelled" && (
        <div className="mt-2 text-right">
          <Link
            to="/order/$orderNumber"
            params={{ orderNumber: order.order_number }}
            className="text-sm text-primary hover:underline"
          >
            {order.payment_method === "momo" ? "View payment instructions →" : "View order →"}
          </Link>
        </div>
      )}
      {showSteps && order.status !== "cancelled" && (
        <ol className="mt-4 grid grid-cols-5 gap-1 text-center text-[11px]">
          {ORDER_STEPS.map((s, i) => (
            <li key={s}>
              <div className={`mx-auto mb-1 h-2 rounded-full ${i <= idx ? "bg-primary" : "bg-muted"}`} />
              <span className={i <= idx ? "font-semibold" : "text-muted-foreground"}>{STATUS_LABEL[s]}</span>
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}
