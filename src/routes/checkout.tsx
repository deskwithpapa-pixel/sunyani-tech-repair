import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { CheckCircle2, Loader2, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { BUSINESS, formatGHS, whatsappLink } from "@/lib/site";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout  iAURA Mobile Sunyani" },
      { name: "description", content: "Complete your iAURA Mobile order: store pickup in Sunyani, local delivery or nationwide dispatch. Pay cash or Mobile Money." },
      { property: "og:title", content: "Checkout  iAURA Mobile" },
      { property: "og:description", content: "Pickup in Sunyani or delivery across Ghana. Cash or Mobile Money." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CheckoutPage,
});

type Delivery = "pickup" | "sunyani" | "nationwide";
type PlacedOrder = {
  number: string;
  total: number;
  items: { name: string; quantity: number; price: number; isPreorder: boolean | undefined }[];
};
const DELIVERY: { id: Delivery; label: string; desc: string }[] = [
  { id: "pickup", label: "Store pickup — Free", desc: BUSINESS.address },
  { id: "sunyani", label: "Sunyani delivery — GH₵15", desc: "Same/next day. Free on orders from GH₵200." },
  { id: "nationwide", label: "Nationwide dispatch — GH₵35", desc: "Sent via bus/courier parcel service." },
];
const REGIONS = ["Bono", "Bono East", "Ahafo", "Ashanti", "Greater Accra", "Eastern", "Western", "Western North", "Central", "Volta", "Oti", "Northern", "Savannah", "North East", "Upper East", "Upper West"];

const fee = (d: Delivery, sub: number) => (d === "pickup" ? 0 : d === "sunyani" ? (sub >= 200 ? 0 : 15) : 35);

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(100),
  phone: z.string().trim().regex(/^(\+?233|0)\d{9}$/, "Enter a valid Ghana number, e.g. 0201801637"),
  region: z.string().max(60),
  city: z.string().trim().max(60),
  area: z.string().trim().max(100),
  street: z.string().trim().max(200),
  landmark: z.string().trim().max(200),
  instructions: z.string().trim().max(500),
  notes: z.string().trim().max(500),
});

const orderRowSchema = z.object({
  order_number: z.string().min(1),
  total: z.coerce.number().finite().nonnegative(),
});

function orderErrorMessage(error: { message?: string; code?: string }): string {
  const message = error.message ?? "";
  if (error.code === "P0001" && message) return message;
  if (/stock|quantity|unavailable|sold out|only \d+ left/i.test(message)) return message;
  if (/please sign in|jwt|session|token|unauthorized/i.test(message) || error.code === "PGRST301") {
    return "Your session expired. Please sign in again and retry.";
  }
  if (/permission denied for function/i.test(message)) {
    return "Ordering is temporarily unavailable. Please contact us on WhatsApp so we can take your order manually.";
  }
  if (/row-level security|permission denied|insufficient privilege/i.test(message)) {
    return "We couldn't place your order. Please sign in again or contact us on WhatsApp.";
  }
  if (/failed to fetch|network|load failed/i.test(message)) {
    return "We couldn't reach our server. Check your connection and try again.";
  }
  return "Could not place your order. Please try again.";
}

function CheckoutPage() {
  const { user, loading } = useAuth();
  const { items, subtotal, clear } = useCart();
  const [delivery, setDelivery] = useState<Delivery>("pickup");
  const [payment, setPayment] = useState<"cash" | "momo">("cash");
  const [form, setForm] = useState({ name: "", phone: "", region: "Bono", city: "Sunyani", area: "", street: "", landmark: "", instructions: "", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  /** Synchronous re-entry lock: React state updates are async, so a fast
   *  double-click could otherwise fire place_order twice. */
  const submittingRef = useRef(false);

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || (user.user_metadata?.["full_name"] ?? ""), phone: f.phone || (user.user_metadata?.["phone"] ?? "") }));
  }, [user]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  if (placed) {
    const placedNeedsAddress = form.area || form.city || form.region ? delivery !== "pickup" : delivery !== "pickup";
    const hasPreorder = placed.items.some((item) => item.isPreorder);
    const itemsText = placed.items
      .map(
        (i) =>
          `- ${i.isPreorder ? "[PRE-ORDER] " : ""}${i.name} x ${i.quantity} - ${formatGHS(i.price * i.quantity)}`,
      )
      .join("\n");
    const deliveryText = delivery === "pickup" ? "Store pickup" : delivery === "sunyani" ? "Sunyani delivery" : "Nationwide dispatch";
    const paymentText = payment === "momo" ? "MoMo Direct" : "Pay on Delivery";
    const momoRef = payment === "momo" ? placed.number : "";
    const msg = `${hasPreorder ? "[PRE-ORDER]\n" : ""} *NEW iAURA MOBILE ORDER*\n----------------------------------\n*Items:*\n${itemsText}\n----------------------------------\n*Total:* ${formatGHS(placed.total)}\n\n *Customer Details:*\n- Name: ${form.name}\n- Phone: ${form.phone}\n- Delivery Location: ${placedNeedsAddress ? `${form.area}, ${form.city}, ${form.region}${form.street ? ", " + form.street : ""}${form.landmark ? " (Near: " + form.landmark + ")" : ""}` : deliveryText}\n- Payment Choice: ${paymentText}\n- MoMo Transaction Ref (if paid): ${momoRef}\n----------------------------------\nPlease confirm my order and delivery arrangement!`;
    return (
      <section className="mx-auto max-w-xl px-4 py-16 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-primary" />
        <h1 className="mt-4 font-display text-3xl font-bold">Order received</h1>
        <p className="mt-2 text-muted-foreground">Your order number is</p>
        <p className="mt-1 font-mono text-2xl font-bold">{placed.number}</p>
        <p className="mt-2 text-sm">Total {formatGHS(placed.total)}  Status: <span className="rounded-full bg-muted px-2 py-0.5">Pending</span></p>
        {payment === "momo" && (
          <div className="mt-4 rounded-xl bg-muted p-4 text-sm text-left space-y-1">
            <p className="font-semibold text-center">MTN MoMo / Telecel Cash</p>
            <p>MTN MoMo: <b>0595061092</b> (Papa Kweku Andoh)</p>
            <p>Telecel Cash: <b>0201801637</b> (Papa Kweku Andoh)</p>
            <p className="text-center pt-1">Reference: <b>{placed.number}</b></p>
          </div>
        )}
        <p className="mt-4 text-sm text-muted-foreground">We will call or WhatsApp you to confirm your order.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild><a href={`https://wa.me/233201801637?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer"><MessageCircle className="mr-2 h-4 w-4" />Confirm & Send Order via WhatsApp</a></Button>
          <Button asChild variant="outline"><Link to="/track-order">Track your order</Link></Button>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Nothing to check out</h1>
        <p className="mt-2 text-muted-foreground">Your basket is empty.</p>
        <Button asChild className="mt-6"><Link to="/shop">Go to shop</Link></Button>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Sign in to check out</h1>
        <p className="mt-2 text-muted-foreground">{loading ? "Checking your account" : "An account lets you track your order. Your basket is saved."}</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild><Link to="/login">Sign in</Link></Button>
          <Button asChild variant="outline"><Link to="/register">Create account</Link></Button>
        </div>
      </section>
    );
  }

  const deliveryFee = fee(delivery, subtotal);
  const total = subtotal + deliveryFee;
  const needsAddress = delivery !== "pickup";

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current || placed) return;
    setServerError(null);
    const parsed = schema.safeParse(form);
    const errs: Record<string, string> = {};
    if (!parsed.success) parsed.error.issues.forEach((i) => (errs[String(i.path[0])] = i.message));
    if (needsAddress) {
      if (!form.city.trim()) errs["city"] = "Enter your town or city";
      if (!form.area.trim()) errs["area"] = "Enter your area";
      if (!form.landmark.trim()) errs["landmark"] = "A landmark helps our rider find you";
    }
    setErrors(errs);
    if (!parsed.success || Object.keys(errs).length) return;

    const lineItems = items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
    }));
    if (
      lineItems.some(
        (item) => !item.product_id || !Number.isInteger(item.quantity) || item.quantity < 1,
      )
    ) {
      setServerError("Some items in your basket are invalid. Please review your cart and try again.");
      return;
    }

    const contact = parsed.data;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      // Prices, delivery fee and stock are re-validated inside the
      // place_order RPC  the client total is never trusted.
      const { data, error } = await supabase.rpc("place_order", {
        _items: lineItems,
        _delivery_method: delivery,
        _payment_method: payment,
        _contact_name: contact.name,
        _contact_phone: contact.phone,
        _region: needsAddress ? contact.region : "",
        _city: needsAddress ? contact.city : "",
        _area: needsAddress ? contact.area : "",
        _street_address: needsAddress ? contact.street : "",
        _landmark: needsAddress ? contact.landmark : "",
        _instructions: needsAddress ? contact.instructions : "",
        _notes: contact.notes,
      });
      const rows = Array.isArray(data) ? data : data ? [data] : [];
      const row = orderRowSchema.safeParse(rows[0]);
      if (error || !row.success) {
        if (error) console.error("[checkout] place_order failed", error);
        setServerError(
          error
            ? orderErrorMessage(error)
            : "We couldn't confirm your order. Check your orders page before trying again, or contact us on WhatsApp.",
        );
        return;
      }
      setPlaced({
        number: row.data.order_number,
        total: row.data.total,
        items: items.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          isPreorder: item.isPreorder,
        })),
      });
      clear();
      window.scrollTo({ top: 0 });
    } catch {
      setServerError("Could not place your order. Please check your connection and try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const field = (k: keyof typeof form, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={k}>{label}</Label>
      <Input id={k} value={form[k]} onChange={set(k)} aria-invalid={!!errors[k]} {...props} />
      {errors[k] && <p className="text-xs text-destructive">{errors[k]}</p>}
    </div>
  );

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">Checkout</h1>
      <form onSubmit={submit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]" noValidate>
        <div className="space-y-6">
          <fieldset className="rounded-2xl border bg-card p-6 shadow-sm">
            <legend className="px-1 font-display font-semibold">1. Contact</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("name", "Full name", { autoComplete: "name" })}
              {field("phone", "Phone number", { type: "tel", autoComplete: "tel", placeholder: "020 180 1637" })}
            </div>
          </fieldset>

          <fieldset className="rounded-2xl border bg-card p-6 shadow-sm">
            <legend className="px-1 font-display font-semibold">2. Delivery</legend>
            <div className="space-y-3">
              {DELIVERY.map((d) => (
                <label key={d.id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${delivery === d.id ? "border-primary bg-primary/5" : ""}`}>
                  <input type="radio" name="delivery" checked={delivery === d.id} onChange={() => setDelivery(d.id)} className="mt-1 accent-[hsl(var(--primary))]" />
                  <span><span className="block font-medium">{d.label}</span><span className="text-sm text-muted-foreground">{d.desc}</span></span>
                </label>
              ))}
            </div>
            {needsAddress && (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="region">Region</Label>
                  <select id="region" value={form.region} onChange={set("region")} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
                    {REGIONS.map((r) => <option key={r}>{r}</option>)}
                  </select>
                </div>
                {field("city", "Town / city")}
                {field("area", "Area / suburb", { placeholder: "e.g. Area 3, Fiapre, Penkwase" })}
                {field("street", "Street or house (optional)")}
                <div className="sm:col-span-2">{field("landmark", "Nearest landmark", { placeholder: "e.g. Behind Ecobank" })}</div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="instructions">Delivery instructions (optional)</Label>
                  <Textarea id="instructions" value={form.instructions} onChange={set("instructions")} rows={2} />
                </div>
              </div>
            )}
          </fieldset>

          <fieldset className="rounded-2xl border bg-card p-6 shadow-sm">
            <legend className="px-1 font-display font-semibold">3. Payment</legend>
            <div className="space-y-3">
              {([["cash", "Pay on Delivery", "Pay cash when you receive your items."], ["momo", "MoMo Direct", "Pay via Mobile Money before delivery/pickup confirmation."] ] as const).map(([id, label, desc]) => (
                <label key={id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${payment === id ? "border-primary bg-primary/5" : ""}`}>
                  <input type="radio" name="payment" checked={payment === id} onChange={() => setPayment(id)} className="mt-1" />
                  <span><span className="block font-medium">{label}</span><span className="text-sm text-muted-foreground">{desc}</span></span>
                </label>
              ))}
            </div>
            {payment === "momo" && (
              <div className="mt-4 rounded-xl bg-muted p-4 text-sm space-y-1">
                <p className="font-semibold">Pay to:</p>
                <p>MTN MoMo: <b>0595061092</b> (Papa Kweku Andoh)</p>
                <p>Telecel Cash: <b>0201801637</b> (Papa Kweku Andoh)</p>
                <p className="text-xs text-muted-foreground pt-1">Use your order number as reference after placing the order.</p>
              </div>
            )}
            <p className="mt-3 text-xs text-muted-foreground">No card or online payment is taken on this site.</p>
          </fieldset>
        </div>

        <aside className="h-fit space-y-4 rounded-2xl border bg-card p-6 shadow-sm lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-semibold">4. Review order</h2>
          <ul className="space-y-2 text-sm">
            {items.map((i) => (
              <li key={i.productId} className="flex justify-between gap-2"><span>{i.quantity}  {i.name}</span><span>{formatGHS(i.price * i.quantity)}</span></li>
            ))}
          </ul>
          <div className="space-y-1 border-t pt-3 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatGHS(subtotal)}</span></div>
            <div className="flex justify-between"><span>Delivery</span><span>{deliveryFee === 0 ? "Free" : formatGHS(deliveryFee)}</span></div>
            <div className="flex justify-between pt-2 text-base font-bold"><span>Total</span><span>{formatGHS(total)}</span></div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notes">Order notes (optional)</Label>
            <Textarea id="notes" value={form.notes} onChange={set("notes")} rows={2} />
          </div>
          {serverError && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{serverError}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={submitting || !!placed} aria-busy={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitting ? "Placing order" : "Place order"}
          </Button>
          <p className="text-xs text-muted-foreground">Final prices are confirmed from current stock when you place the order.</p>
        </aside>
      </form>
    </section>
  );
}
