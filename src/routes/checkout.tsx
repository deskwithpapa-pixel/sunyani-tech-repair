import { useEffect, useState } from "react";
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
      { title: "Checkout — iAURA Mobile Sunyani" },
      { name: "description", content: "Complete your iAURA Mobile order: store pickup in Sunyani, local delivery or nationwide dispatch. Pay cash or Mobile Money." },
      { property: "og:title", content: "Checkout — iAURA Mobile" },
      { property: "og:description", content: "Pickup in Sunyani or delivery across Ghana. Cash or Mobile Money." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CheckoutPage,
});

type Delivery = "pickup" | "sunyani" | "nationwide";
const DELIVERY: { id: Delivery; label: string; desc: string }[] = [
  { id: "pickup", label: "Store pickup — Free", desc: BUSINESS.address },
  { id: "sunyani", label: "Sunyani delivery — GH₵ 15", desc: "Same/next day. Free on orders over GH₵ 200." },
  { id: "nationwide", label: "Nationwide dispatch — GH₵ 35", desc: "Sent via bus/courier parcel service." },
];
const REGIONS = ["Bono", "Bono East", "Ahafo", "Ashanti", "Greater Accra", "Eastern", "Western", "Western North", "Central", "Volta", "Oti", "Northern", "Savannah", "North East", "Upper East", "Upper West"];

const fee = (d: Delivery, sub: number) => (d === "pickup" ? 0 : d === "sunyani" ? (sub >= 200 ? 0 : 15) : 35);

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(100),
  phone: z.string().trim().regex(/^(\+?233|0)\d{9}$/, "Enter a valid Ghana number, e.g. 0201801617"),
  region: z.string().max(60),
  city: z.string().trim().max(60),
  area: z.string().trim().max(100),
  street: z.string().trim().max(200),
  landmark: z.string().trim().max(200),
  instructions: z.string().trim().max(500),
  notes: z.string().trim().max(500),
});

function CheckoutPage() {
  const { user, loading } = useAuth() as ReturnType<typeof useAuth> & { loading?: boolean };
  const { items, subtotal, clear } = useCart();
  const [delivery, setDelivery] = useState<Delivery>("pickup");
  const [payment, setPayment] = useState<"cash" | "momo">("cash");
  const [form, setForm] = useState({ name: "", phone: "", region: "Bono", city: "Sunyani", area: "", street: "", landmark: "", instructions: "", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<{ number: string; total: number } | null>(null);

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || (user.user_metadata?.full_name ?? ""), phone: f.phone || (user.user_metadata?.phone ?? "") }));
  }, [user]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  if (placed) {
    const msg = `Hello iAURA Mobile, I just placed order ${placed.number} (${formatGHS(placed.total)}) — name: ${form.name}.`;
    return (
      <section className="mx-auto max-w-xl px-4 py-16 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-primary" />
        <h1 className="mt-4 font-display text-3xl font-bold">Order received</h1>
        <p className="mt-2 text-muted-foreground">Your order number is</p>
        <p className="mt-1 font-mono text-2xl font-bold">{placed.number}</p>
        <p className="mt-2 text-sm">Total {formatGHS(placed.total)} · Status: <span className="rounded-full bg-muted px-2 py-0.5">Pending</span></p>
        {payment === "momo" && (
          <p className="mt-4 rounded-xl bg-muted p-3 text-sm">Send Mobile Money to <b>{BUSINESS.phoneDisplay}</b> using reference <b>{placed.number}</b>. We confirm payment before dispatch.</p>
        )}
        <p className="mt-4 text-sm text-muted-foreground">We will call or WhatsApp you to confirm your order.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild><a href={whatsappLink(msg)} target="_blank" rel="noreferrer"><MessageCircle className="mr-2 h-4 w-4" />Message us on WhatsApp</a></Button>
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
        <p className="mt-2 text-muted-foreground">{loading ? "Checking your account…" : "An account lets you track your order. Your basket is saved."}</p>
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

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    const parsed = schema.safeParse(form);
    const errs: Record<string, string> = {};
    if (!parsed.success) parsed.error.issues.forEach((i) => (errs[String(i.path[0])] = i.message));
    if (needsAddress) {
      if (!form.city.trim()) errs.city = "Enter your town or city";
      if (!form.area.trim()) errs.area = "Enter your area";
      if (!form.landmark.trim()) errs.landmark = "A landmark helps our rider find you";
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    const { data, error } = await supabase.rpc("place_order", {
      _items: items.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
      _delivery_method: delivery,
      _payment_method: payment,
      _contact_name: form.name,
      _contact_phone: form.phone,
      _region: needsAddress ? form.region : "",
      _city: needsAddress ? form.city : "",
      _area: needsAddress ? form.area : "",
      _street_address: needsAddress ? form.street : "",
      _landmark: needsAddress ? form.landmark : "",
      _instructions: needsAddress ? form.instructions : "",
      _notes: form.notes,
    });
    setSubmitting(false);
    const row = Array.isArray(data) ? data[0] : null;
    if (error || !row) {
      setServerError(error?.message ?? "Could not place your order. Please try again.");
      return;
    }
    setPlaced({ number: row.order_number, total: Number(row.total) });
    clear();
    window.scrollTo({ top: 0 });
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
              {field("phone", "Phone number", { type: "tel", autoComplete: "tel", placeholder: "020 180 1617" })}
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
              {([["cash", "Cash on pickup / delivery", "Pay when you receive your items."], ["momo", "Mobile Money (MTN, Telecel, AT)", `Send to ${BUSINESS.phoneDisplay} with your order number as reference. We confirm before dispatch.`]] as const).map(([id, label, desc]) => (
                <label key={id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${payment === id ? "border-primary bg-primary/5" : ""}`}>
                  <input type="radio" name="payment" checked={payment === id} onChange={() => setPayment(id)} className="mt-1" />
                  <span><span className="block font-medium">{label}</span><span className="text-sm text-muted-foreground">{desc}</span></span>
                </label>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">No card or online payment is taken on this site.</p>
          </fieldset>
        </div>

        <aside className="h-fit space-y-4 rounded-2xl border bg-card p-6 shadow-sm lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-semibold">4. Review order</h2>
          <ul className="space-y-2 text-sm">
            {items.map((i) => (
              <li key={i.productId} className="flex justify-between gap-2"><span>{i.quantity} × {i.name}</span><span>{formatGHS(i.price * i.quantity)}</span></li>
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
          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Place order
          </Button>
          <p className="text-xs text-muted-foreground">Final prices are confirmed from current stock when you place the order.</p>
        </aside>
      </form>
    </section>
  );
}
