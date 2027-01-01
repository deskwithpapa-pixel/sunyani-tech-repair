import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { AlertTriangle, Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import {
  BUSINESS,
  PAYMENT_CONFIG,
  formatGHS,
  paymentConfigured,
  whatsappLink,
} from "@/lib/site";
import { PhoneAuth } from "@/components/auth/PhoneAuth";
import { PolicyAcceptance } from "@/components/site/PolicyAcceptance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout | iAura" },
      { name: "description", content: "Complete your iAura order with delivery across Ghana. Pay cash or Mobile Money." },
      { property: "og:title", content: "Checkout  iAura" },
      { property: "og:description", content: "Delivery across Ghana. Cash or Mobile Money." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CheckoutPage,
});

type Delivery = "accra" | "kumasi" | "sunyani" | "nationwide";
type PaymentChoice = "cash" | "momo";

const DELIVERY: { id: Delivery; label: string; desc: string }[] = [
  { id: "accra", label: "Accra delivery — GH₵20", desc: "Free on orders from GH₵350." },
  { id: "kumasi", label: "Kumasi delivery — GH₵20", desc: "Free on orders from GH₵350." },
  { id: "sunyani", label: "Sunyani delivery — GH₵20", desc: "Free on orders from GH₵350." },
  { id: "nationwide", label: "Other locations — fee confirmed after order", desc: "Sent via bus/courier parcel service. We contact you with the delivery fee." },
];
const REGIONS = ["Bono", "Bono East", "Ahafo", "Ashanti", "Greater Accra", "Eastern", "Western", "Western North", "Central", "Volta", "Oti", "Northern", "Savannah", "North East", "Upper East", "Upper West"];

// Must match place_order_v3. Nationwide fees are agreed with the customer after ordering.
const fee = (d: Delivery, sub: number) =>
  d === "sunyani" || d === "accra" || d === "kumasi" ? (sub >= 350 ? 0 : 20) : 0;

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(100),
  phone: z.string().trim().regex(/^(\+?233|0)\d{9}$/, "Enter a valid Ghana number, e.g. 0595061092"),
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

function newClientReference() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `order-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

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
  const navigate = useNavigate();
  const [delivery, setDelivery] = useState<Delivery>("accra");
  const [payment, setPayment] = useState<PaymentChoice>("momo");
  const [form, setForm] = useState({ name: "", phone: "", region: "Greater Accra", city: "Accra", area: "", street: "", landmark: "", instructions: "", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const clientReference = useRef("");

  useEffect(() => {
    clientReference.current = newClientReference();
  }, []);

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || (user.user_metadata?.["full_name"] ?? ""), phone: f.phone || (user.user_metadata?.["phone"] ?? user.phone ?? "") }));
  }, [user]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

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
      <section className="mx-auto max-w-md px-4 py-12">
        <h1 className="font-display text-2xl font-extrabold">Almost there</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {loading ? "Checking your account…" : "Enter your phone number to continue. We'll text you a code so you can track your order. Your basket is saved."}
        </p>
        {!loading && (
          <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
            <PhoneAuth idPrefix="co" onDone={() => {}} />
          </div>
        )}
        {!loading && (
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Prefer email? <Link to="/login" className="font-semibold text-primary hover:underline">Sign in with email</Link>
          </p>
        )}
      </section>
    );
  }

  const deliveryFee = fee(delivery, subtotal);
  const total = subtotal + deliveryFee;
  const needsAddress = true;
  const paymentBlocked = payment === "momo" && !paymentConfigured;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current) return;
    if (!acceptedPolicies) {
      setServerError("Please accept the Terms and Privacy Policy to place your order.");
      return;
    }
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

    if (paymentBlocked) {
      setServerError("Mobile Money is not configured yet. Please choose Pay on Delivery or contact us.");
      return;
    }

    const lineItems = items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
    }));
    if (
      lineItems.some(
        (item) => !item.product_id || !Number.isInteger(item.quantity) || item.quantity < 1,
      )
    ) {
      setServerError("Some items in your basket are invalid. Please review your basket and try again.");
      return;
    }

    const contact = parsed.data;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc("place_order_v3", {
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
        _client_reference: clientReference.current || null,
        _accept_policies: true,
      });
      const rows = Array.isArray(data) ? data : data ? [data] : [];
      const row = orderRowSchema.safeParse(rows[0]);
      if (error || !row.success) {
        if (error) console.error("[checkout] place_order_v3 failed", error);
        setServerError(
          error
            ? orderErrorMessage(error)
            : "We couldn't confirm your order. Check your orders page before trying again, or contact us on WhatsApp.",
        );
        return;
      }

      clear();
      await navigate({
        to: "/order/$orderNumber",
        params: { orderNumber: row.data.order_number },
        replace: true,
      });
    } catch {
      setServerError("Could not place your order. Please check your connection and try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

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
              {field("phone", "Phone number", { type: "tel", autoComplete: "tel", placeholder: "059 506 1092" })}
            </div>
          </fieldset>

          <fieldset className="rounded-2xl border bg-card p-6 shadow-sm">
            <legend className="px-1 font-display font-semibold">2. Delivery</legend>
            <div className="space-y-3">
              {DELIVERY.map((d) => (
                <label key={d.id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${delivery === d.id ? "border-primary bg-primary/5" : ""}`}>
                  <input type="radio" name="delivery" checked={delivery === d.id} onChange={() => {
                    setDelivery(d.id);
                    if (d.id === "accra") setForm((f) => ({ ...f, region: "Greater Accra", city: "Accra" }));
                    if (d.id === "kumasi") setForm((f) => ({ ...f, region: "Ashanti", city: "Kumasi" }));
                    if (d.id === "sunyani") setForm((f) => ({ ...f, region: "Bono", city: "Sunyani" }));
                  }} className="mt-1 accent-[hsl(var(--primary))]" />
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
              {([
                ["momo", "Mobile Money — pay before dispatch", "Pay by MTN MoMo or Telecel Cash. You will receive payment instructions after placing the order."],
                ["cash", "Pay on Delivery", "Pay cash when you receive your items."],
              ] as const).map(([id, label, desc]) => (
                <label key={id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${payment === id ? "border-primary bg-primary/5" : ""}`}>
                  <input type="radio" name="payment" checked={payment === id} onChange={() => setPayment(id)} className="mt-1" />
                  <span><span className="block font-medium">{label}</span><span className="text-sm text-muted-foreground">{desc}</span></span>
                </label>
              ))}
            </div>
            {payment === "momo" && (
              <div className="mt-4 rounded-xl bg-muted p-4 text-sm">
                {paymentConfigured ? (
                  <>
                    <p className="font-semibold">Payment is confirmed after checkout</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Your order is saved first. We then show the recipient number, order reference and total, and you report your payment when it is sent.
                    </p>
                    <ul className="mt-3 space-y-1">
                      {PAYMENT_CONFIG.methods.map((method) => (
                        <li key={method.id}>{method.label}: <b>{method.display}</b> ({method.accountName})</li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="flex items-start gap-2 text-destructive">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Mobile Money is not configured yet. Please choose Pay on Delivery or{" "}
                      <a href={whatsappLink()} target="_blank" rel="noreferrer" className="underline">contact us on WhatsApp</a>.
                    </span>
                  </p>
                )}
              </div>
            )}
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5" />
              No card payment is taken on this site. Mobile Money is verified manually.
            </p>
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
            <div className="flex justify-between"><span>Delivery</span><span>{delivery === "nationwide" ? "To be confirmed" : deliveryFee === 0 ? "Free" : formatGHS(deliveryFee)}</span></div>
            <div className="flex justify-between pt-2 text-base font-bold"><span>Total</span><span>{formatGHS(total)}</span></div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notes">Order notes (optional)</Label>
            <Textarea id="notes" value={form.notes} onChange={set("notes")} rows={2} />
          </div>
          <PolicyAcceptance
            id="checkout-policies"
            checked={acceptedPolicies}
            onChange={(checked) => {
              setAcceptedPolicies(checked);
              if (checked) setServerError(null);
            }}
          />
          {serverError && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{serverError}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={submitting || paymentBlocked} aria-busy={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitting ? "Placing order" : "Place order"}
          </Button>
          <p className="text-xs text-muted-foreground">Final prices are confirmed from current stock when you place the order.</p>
        </aside>
      </form>
    </section>
  );
}
