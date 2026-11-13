import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Container, Section, SectionHeading } from "@/components/site/Section";
import { BUSINESS, DEVICE_BRANDS, whatsappLink } from "@/lib/site";
import { DEVICE_CONDITIONS, STORAGE_OPTIONS, submitSellRequest } from "@/lib/requests";
import { useAuth } from "@/lib/auth";
import { RequestImageUpload } from "@/components/site/RequestImageUpload";

export const Route = createFileRoute("/buy-sell")({
  head: () => ({
    meta: [
      { title: "Sell Your Phone — iAURA Mobile, Sunyani" },
      {
        name: "description",
        content:
          "Sell your pre-owned phone through iAURA Mobile in Sunyani, Ghana. Tell us the device and your asking price and we'll get back to you.",
      },
      { property: "og:title", content: "Sell Your Phone — iAURA Mobile" },
      {
        property: "og:description",
        content: "A safer way to sell a used device in Sunyani.",
      },
    ],
  }),
  component: BuySellPage,
});

type Errors = Partial<Record<"brand" | "model" | "condition" | "name" | "phone" | "price", string>>;

const STEPS = [
  { t: "Tell us about the device", d: "Brand, model, storage, condition and the price you have in mind." },
  { t: "We review it", d: "Our team checks the details and contacts you to arrange an inspection." },
  { t: "Inspection & payment", d: "We verify the device at our shop in Sunyani and agree the final deal in person." },
];

function BuySellPage() {
  const { user } = useAuth();
  const [errors, setErrors] = useState<Errors>({});
  const [trackingCode, setTrackingCode] = useState<string | null>(null);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [photosUploading, setPhotosUploading] = useState(false);

  const submit = useMutation({
    mutationFn: submitSellRequest,
    onSuccess: (code) => {
      setTrackingCode(code);
      setImageUrls([]);
      toast.success("Sell request received", {
        description: `Your tracking code is ${code}.`,
      });
    },
    onError: () => toast.error("Could not send your sell request. Please try again."),
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submit.isPending || photosUploading) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const get = (k: string) => String(data.get(k) ?? "").trim();

    const next: Errors = {};
    if (!get("brand")) next.brand = "Select the device brand.";
    if (!get("model")) next.model = "Enter the device model.";
    if (!get("condition")) next.condition = "Select the condition.";
    if (!get("name")) next.name = "Enter your name.";
    const phone = get("phone");
    if (!phone) next.phone = "Enter a phone number we can reach you on.";
    else if (phone.replace(/\D/g, "").length < 9) next.phone = "Enter a valid phone number.";
    const priceRaw = get("price");
    let askingPrice: number | null = null;
    if (priceRaw) {
      const n = Number(priceRaw);
      if (!Number.isFinite(n) || n <= 0 || n > 1_000_000) next.price = "Enter a sensible amount in GH₵.";
      else askingPrice = Math.round(n * 100) / 100;
    }

    setErrors(next);
    if (Object.keys(next).length > 0) {
      form.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }

    if (imageUrls.length === 0) {
      toast.error("Please add at least 1 photo of the device");
      return;
    }

    submit.mutate({
      userId: user?.id ?? null,
      name: get("name"),
      phone,
      email: get("email"),
      brand: get("brand"),
      model: get("model"),
      storage: get("storage"),
      condition: get("condition"),
      askingPrice,
      faults: get("faults"),
      imageUrls,
    });
  }

  const fieldClass =
    "h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[invalid=true]:border-destructive";

  return (
    <>
      <div className="border-b border-border bg-surface">
        <Container className="py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground">Home</Link> <span aria-hidden="true">/</span> Buy &amp; Sell
          </nav>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Sell your device</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Tell us what you're selling and the price you have in mind. Every device is inspected by
            our technicians in Sunyani before any deal is agreed.
          </p>
        </Container>
      </div>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <div>
            {trackingCode ? (
              <div className="rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-card)]">
                <CheckCircle2 className="size-8 text-brand-green" />
                <h2 className="mt-4 text-xl font-bold">Sell request received</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  Your tracking code is{" "}
                  <span className="font-mono font-bold text-foreground">{trackingCode}</span>.
                  We'll contact you to arrange the inspection.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href={whatsappLink(`Hello iAURA Mobile, I just submitted a sell request ${trackingCode}.`)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-green px-5 py-2.5 text-sm font-semibold text-brand-green-foreground"
                  >
                    <MessageCircle className="size-4" /> Message us
                  </a>
                  <button
                    type="button"
                    onClick={() => setTrackingCode(null)}
                    className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-surface"
                  >
                    Submit another request
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
                <h2 className="text-lg font-bold">Sell request</h2>
                <p className="mt-1 text-sm text-muted-foreground">Fields marked with * are required.</p>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="brand" className="mb-1.5 block text-sm font-medium">Device brand *</label>
                    <select id="brand" name="brand" className={fieldClass} aria-invalid={!!errors.brand} aria-describedby={errors.brand ? "brand-error" : undefined} defaultValue="">
                      <option value="" disabled>Select a brand</option>
                      {DEVICE_BRANDS.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                    {errors.brand && <p id="brand-error" className="mt-1.5 text-xs text-destructive">{errors.brand}</p>}
                  </div>

                  <div>
                    <label htmlFor="model" className="mb-1.5 block text-sm font-medium">Device model *</label>
                    <input id="model" name="model" placeholder="e.g. iPhone 11, Camon 30" maxLength={100} className={fieldClass} aria-invalid={!!errors.model} aria-describedby={errors.model ? "model-error" : undefined} />
                    {errors.model && <p id="model-error" className="mt-1.5 text-xs text-destructive">{errors.model}</p>}
                  </div>

                  <div>
                    <label htmlFor="storage" className="mb-1.5 block text-sm font-medium">Storage</label>
                    <select id="storage" name="storage" className={fieldClass} defaultValue="">
                      <option value="">Select storage</option>
                      {STORAGE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="condition" className="mb-1.5 block text-sm font-medium">Condition *</label>
                    <select id="condition" name="condition" className={fieldClass} aria-invalid={!!errors.condition} aria-describedby={errors.condition ? "condition-error" : undefined} defaultValue="">
                      <option value="" disabled>Select the condition</option>
                      {DEVICE_CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    {errors.condition && <p id="condition-error" className="mt-1.5 text-xs text-destructive">{errors.condition}</p>}
                  </div>

                  <div>
                    <label htmlFor="price" className="mb-1.5 block text-sm font-medium">Asking price (GH₵)</label>
                    <input id="price" name="price" type="number" min="1" step="0.01" inputMode="decimal" placeholder="e.g. 800" className={fieldClass} aria-invalid={!!errors.price} aria-describedby={errors.price ? "price-error" : undefined} />
                    {errors.price && <p id="price-error" className="mt-1.5 text-xs text-destructive">{errors.price}</p>}
                  </div>

                  <div>
                    <label htmlFor="name" className="mb-1.5 block text-sm font-medium">Your name *</label>
                    <input id="name" name="name" autoComplete="name" maxLength={100} className={fieldClass} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} />
                    {errors.name && <p id="name-error" className="mt-1.5 text-xs text-destructive">{errors.name}</p>}
                  </div>

                  <div>
                    <label htmlFor="phone" className="mb-1.5 block text-sm font-medium">Phone number *</label>
                    <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="e.g. 020 000 0000" maxLength={20} className={fieldClass} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "phone-error" : undefined} />
                    {errors.phone && <p id="phone-error" className="mt-1.5 text-xs text-destructive">{errors.phone}</p>}
                  </div>

                  <div>
                    <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email (optional)</label>
                    <input id="email" name="email" type="email" autoComplete="email" maxLength={255} className={fieldClass} />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="faults" className="mb-1.5 block text-sm font-medium">Any faults or damage?</label>
                    <textarea id="faults" name="faults" rows={3} maxLength={2000} placeholder="Cracks, battery issues, buttons not working…" className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                  </div>

                  <div className="sm:col-span-2">
                  <RequestImageUpload
                    urls={imageUrls}
                    onChange={setImageUrls}
                    onUploadStateChange={setPhotosUploading}
                    maxFiles={5}
                    label="Photos of Device"
                  />

                  </div>
                </div>

                {submit.isError && (
                  <p role="alert" className="mt-4 text-sm text-destructive">
                    Something went wrong sending your request. Please try again or call {BUSINESS.phoneDisplay}.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submit.isPending || photosUploading}
                  aria-busy={submit.isPending || photosUploading}
                  className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60 sm:w-auto"
                >
                  {(submit.isPending || photosUploading) && (
                    <Loader2 className="size-4 animate-spin" />
                  )}
                  {photosUploading ? "Waiting for photos…" : "Send sell request"}
                </button>

                {photosUploading && (
                  <p role="status" className="mt-3 text-xs text-muted-foreground">
                    Please wait for your photos to finish uploading before sending the request.
                  </p>
                )}

                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  The final price is agreed after we inspect the device in person. No obligation to
                  sell.
                </p>
              </form>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
              <h2 className="text-base font-semibold">Looking to buy instead?</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Browse the phones and devices we currently have in stock.
              </p>
              <Link to="/shop" className="mt-4 block rounded-xl bg-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground">
                Shop devices
              </Link>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
              <h2 className="text-base font-semibold">Prefer to talk?</h2>
              <div className="mt-4 flex flex-col gap-2">
                <a href={`tel:${BUSINESS.phoneTel}`} className="rounded-xl border border-border px-4 py-3 text-center text-sm font-semibold transition-colors hover:bg-surface">
                  Call {BUSINESS.phoneDisplay}
                </a>
                <a href={whatsappLink("Hello iAURA Mobile, I want to sell my phone.")} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-green px-4 py-3 text-sm font-semibold text-brand-green-foreground">
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">{BUSINESS.address}</p>
            </div>
          </aside>
        </div>
      </Section>

      <Section muted>
        <SectionHeading eyebrow="Process" title="How selling works" />
        <ol className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.t} className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
              <span className="grid size-9 place-items-center rounded-xl bg-accent text-sm font-bold text-accent-foreground">{i + 1}</span>
              <h3 className="mt-4 text-base font-semibold">{s.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.d}</p>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
