import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Loader2, MessageCircle, PackageCheck } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { STATUS_LABEL } from "@/lib/orders";
import { BUSINESS, PAYMENT_CONFIG, formatGHS, paymentConfigured, whatsappLink } from "@/lib/site";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/order/$orderNumber")({
  head: () => ({
    meta: [
      { title: "Order Confirmation — iAURA" },
      {
        name: "description",
        content: "Your iAURA order confirmation and Mobile Money payment instructions.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: OrderConfirmationPage,
});

const DELIVERY_LABEL: Record<string, string> = {
  pickup: "Store pickup",
  sunyani: "Sunyani delivery",
  accra: "Accra delivery",
  kumasi: "Kumasi delivery",
  nationwide: "Nationwide dispatch",
};

function OrderConfirmationPage() {
  const { orderNumber } = Route.useParams();
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();

  const orderQuery = useQuery({
    queryKey: ["order", orderNumber, user?.id ?? "guest"],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(
          "id, order_number, status, payment_status, payment_method, payment_reported_at, delivery_method, delivery_fee, subtotal, total, contact_name, contact_phone, region, city, area, street_address, landmark, instructions, notes, created_at, order_items(id, product_name, quantity, unit_price, line_total)",
        )
        .eq("order_number", orderNumber)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const reportPayment = useMutation({
    mutationFn: async (orderId: string) => {
      const { data, error } = await supabase.rpc("report_order_payment", {
        _order_id: orderId,
      });
      if (error) throw error;
      return Array.isArray(data) ? data[0] : data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["order", orderNumber] });
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      toast.success("Payment reported", {
        description:
          "Your payment report was recorded. iAURA will verify it before marking the order paid.",
      });
    },
    onError: () => {
      toast.error("Could not report your payment", {
        description: "Please try again or contact us on WhatsApp.",
      });
    },
  });

  if (authLoading) {
    return (
      <section className="mx-auto flex max-w-xl justify-center px-4 py-24">
        <Loader2 className="h-6 w-6 animate-spin" />
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Sign in to view this order</h1>
        <p className="mt-2 text-muted-foreground">Use the account you placed the order with.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <Link to="/login">Sign in</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/track-order">Track an order</Link>
          </Button>
        </div>
      </section>
    );
  }

  if (orderQuery.isLoading) {
    return (
      <section className="mx-auto flex max-w-xl justify-center px-4 py-24">
        <Loader2 className="h-6 w-6 animate-spin" />
      </section>
    );
  }

  if (orderQuery.isError) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Could not load your order</h1>
        <p className="mt-2 text-muted-foreground">Check your connection and try again.</p>
        <Button asChild className="mt-6">
          <Link to="/track-order">Track your orders</Link>
        </Button>
      </section>
    );
  }

  const order = orderQuery.data;
  if (!order) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Order not found</h1>
        <p className="mt-2 text-muted-foreground">This order does not exist on your account.</p>
        <Button asChild className="mt-6">
          <Link to="/track-order">Track your orders</Link>
        </Button>
      </section>
    );
  }

  const total = Number(order.total);
  const isMomo = order.payment_method === "momo";
  const isPaid = order.payment_status === "paid";
  const isCancelled = order.status === "cancelled";
  const reportedAt = order.payment_reported_at;
  const showWhatsApp = isMomo && !isPaid && !!reportedAt && !isCancelled;
  const whatsappMessage = `Hello iAURA, I have made payment for my order. Order reference: ${order.order_number}. Amount: GHS ${total.toFixed(2)}. Please confirm receipt of payment.`;
  const deliveryLabel = DELIVERY_LABEL[order.delivery_method] ?? order.delivery_method;

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <div className="rounded-2xl border bg-card p-6 text-center shadow-sm sm:p-8">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary">
          <CheckCircle2 className="h-9 w-9" />
        </span>
        <h1 className="mt-4 font-display text-3xl font-bold">Order placed</h1>
        <p className="mt-2 text-muted-foreground">
          Your order has been saved. Keep this reference safe.
        </p>
        <p className="mt-4 font-mono text-2xl font-bold">{order.order_number}</p>
        <p className="mt-2 text-sm">
          Total <b>{formatGHS(total)}</b> · Status{" "}
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
            {STATUS_LABEL[order.status] ?? order.status}
          </span>
          {isPaid ? (
            <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
              Paid
            </span>
          ) : reportedAt ? (
            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
              Payment reported
            </span>
          ) : null}
        </p>
      </div>

      {isMomo && !isPaid && !isCancelled ? (
        <div className="mt-6 rounded-2xl border bg-card p-6 shadow-sm">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            <PackageCheck className="h-5 w-5 text-primary" />
            Payment instructions
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Pay the total below using Mobile Money, then report your payment. Your order is not
            marked paid until we verify the transfer.
          </p>
          {order.delivery_method === "nationwide" && Number(order.delivery_fee) === 0 ? (
            <p className="mt-2 text-sm font-semibold">
              The delivery fee is not included. We will contact you with the amount.
            </p>
          ) : null}

          <dl className="mt-4 grid gap-3 rounded-xl bg-muted p-4 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted-foreground">Order reference</dt>
              <dd className="font-mono font-bold">{order.order_number}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted-foreground">Amount due</dt>
              <dd className="font-bold">{formatGHS(total)}</dd>
            </div>
          </dl>

          {paymentConfigured ? (
            <>
              <div className="mt-4 space-y-2 text-sm">
                {PAYMENT_CONFIG.methods.map((method) => (
                  <div key={method.id} className="rounded-xl border p-3">
                    <p className="font-semibold">{method.label}</p>
                    <p className="font-mono text-lg font-bold">{method.display}</p>
                    <p className="text-xs text-muted-foreground">
                      Account name: {method.accountName}
                    </p>
                  </div>
                ))}
              </div>
              <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                {PAYMENT_CONFIG.instructions.map((instruction) => (
                  <li key={instruction}>{instruction}</li>
                ))}
              </ol>
              <p className="mt-3 text-xs text-muted-foreground">{PAYMENT_CONFIG.note}</p>

              {reportedAt ? (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                  <p className="font-semibold">Payment report submitted</p>
                  <p className="mt-1">
                    We recorded your report on {new Date(reportedAt).toLocaleString("en-GH")}. It is
                    awaiting verification — this does not mean the payment has been confirmed yet.
                  </p>
                </div>
              ) : (
                <Button
                  type="button"
                  size="lg"
                  className="mt-5 w-full"
                  disabled={reportPayment.isPending}
                  onClick={() => reportPayment.mutate(order.id)}
                >
                  {reportPayment.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {reportPayment.isPending ? "Recording payment report" : "I've Made Payment"}
                </Button>
              )}
              {reportPayment.isError && (
                <p role="alert" className="mt-3 text-sm text-destructive">
                  We couldn't record your payment report. Please try again or contact us.
                </p>
              )}
            </>
          ) : (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Mobile Money is not configured yet, so payment instructions cannot be shown. Please
                contact us on WhatsApp before sending money.
              </span>
            </p>
          )}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border bg-card p-6 shadow-sm">
          <h2 className="font-display text-xl font-bold">
            {isPaid ? "Payment verified" : isCancelled ? "Order cancelled" : "Pay on delivery"}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {isPaid
              ? "iAURA has verified your payment. Thank you."
              : isCancelled
                ? "This order was cancelled. Contact us if you need help."
                : "No online payment is needed. Pay cash when you receive your items."}
          </p>
        </div>
      )}

      {showWhatsApp ? (
        <div className="mt-6 rounded-2xl border border-brand-green/30 bg-brand-green/5 p-6 text-center shadow-sm">
          <h2 className="font-display text-xl font-bold">Confirm your payment on WhatsApp</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
            This is optional. Send us your order reference and total so we can match your transfer
            faster.
          </p>
          <Button asChild size="lg" className="mt-4">
            <a href={whatsappLink(whatsappMessage)} target="_blank" rel="noreferrer">
              <MessageCircle className="mr-2 h-4 w-4" />
              Confirm payment on WhatsApp
            </a>
          </Button>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <h2 className="font-display font-semibold">Items</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {order.order_items.map((item) => (
              <li key={item.id} className="flex justify-between gap-2">
                <span>
                  {item.quantity} × {item.product_name}
                </span>
                <span>{formatGHS(Number(item.line_total))}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 space-y-1 border-t pt-3 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatGHS(Number(order.subtotal))}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery</span>
              <span>
                {Number(order.delivery_fee) > 0
                  ? formatGHS(Number(order.delivery_fee))
                  : order.delivery_method === "nationwide"
                    ? "To be confirmed"
                    : "Free"}
              </span>
            </div>
            <div className="flex justify-between font-bold">
              <span>Total</span>
              <span>{formatGHS(total)}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <h2 className="font-display font-semibold">Delivery & contact</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-muted-foreground">Method</dt>
              <dd>{deliveryLabel}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Name</dt>
              <dd>{order.contact_name}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Phone</dt>
              <dd>{order.contact_phone}</dd>
            </div>
            {order.delivery_method !== "pickup" ? (
              <div>
                <dt className="text-muted-foreground">Address</dt>
                <dd>
                  {[order.area, order.city, order.region, order.street_address]
                    .filter(Boolean)
                    .join(", ")}
                </dd>
                {order.landmark ? (
                  <dd className="text-xs text-muted-foreground">Landmark: {order.landmark}</dd>
                ) : null}
              </div>
            ) : (
              <div>
                <dt className="text-muted-foreground">Collection</dt>
                <dd>Arranged with you by phone or WhatsApp</dd>
              </div>
            )}
            {order.instructions ? (
              <div>
                <dt className="text-muted-foreground">Instructions</dt>
                <dd>{order.instructions}</dd>
              </div>
            ) : null}
          </dl>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link to="/track-order">Track your order</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/shop">Continue shopping</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to="/contact">Contact us</Link>
        </Button>
      </div>
    </section>
  );
}
