import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { CheckCircle2, MessageCircle, Upload } from "lucide-react";
import { Container, Section, SectionHeading, PlaceholderNote } from "@/components/site/Section";
import { BUSINESS, DEVICE_BRANDS, REPAIR_ISSUES, whatsappLink } from "@/lib/site";

export const Route = createFileRoute("/repairs")({
  head: () => ({
    meta: [
      { title: "Phone Repairs in Sunyani, Ghana | Book a Repair — iAURA Mobile" },
      {
        name: "description",
        content:
          "Book a professional phone repair in Sunyani, Ghana. Screen replacement, battery, charging port, water damage and diagnostics at iAURA Mobile.",
      },
      { property: "og:title", content: "Book a Phone Repair | iAURA Mobile" },
      {
        property: "og:description",
        content: "Screens, batteries, charging ports and diagnostics — repairs handled in Sunyani.",
      },
    ],
  }),
  component: RepairsPage,
});

type Errors = Partial<Record<"brand" | "model" | "issue" | "name" | "phone", string>>;

const STEPS = [
  { t: "Tell us the fault", d: "Send the device details and the issue through the form, WhatsApp or a call." },
  { t: "Diagnostics", d: "We inspect the device and identify what actually needs replacing." },
  { t: "You approve", d: "We share the assessment and cost. Nothing is repaired until you agree." },
  { t: "Repair & collect", d: "We complete the work and let you know when it's ready for pickup." },
];

function RepairsPage() {
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const get = (k: string) => String(data.get(k) ?? "").trim();

    const next: Errors = {};
    if (!get("brand")) next.brand = "Select your device brand.";
    if (!get("model")) next.model = "Enter your device model.";
    if (!get("issue")) next.issue = "Select the repair issue.";
    if (!get("name")) next.name = "Enter your name.";
    const phone = get("phone");
    if (!phone) next.phone = "Enter a phone number we can reach you on.";
    else if (phone.replace(/\D/g, "").length < 9) next.phone = "Enter a valid phone number.";

    setErrors(next);
    if (Object.keys(next).length > 0) {
      form.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }

    const message = [
      "New repair request from the iAURA Mobile website:",
      `Name: ${get("name")}`,
      `Phone: ${phone}`,
      `Device: ${get("brand")} ${get("model")}`,
      `Issue: ${get("issue")}`,
      get("date") ? `Preferred date: ${get("date")}` : null,
      get("description") ? `Details: ${get("description")}` : null,
      fileName ? `(Customer has a photo to send: ${fileName})` : null,
    ]
      .filter(Boolean)
      .join("\n");

    window.open(whatsappLink(message), "_blank", "noopener");
    setSubmitted(true);
  }

  const fieldClass =
    "h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[invalid=true]:border-destructive";

  return (
    <>
      <div className="border-b border-border bg-surface">
        <Container className="py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground">Home</Link> <span aria-hidden="true">/</span> Repairs
          </nav>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Book a repair</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Screens, batteries, charging ports, water damage and software faults. Send us the
            details and we'll confirm the assessment before any work begins. No payment is taken
            online.
          </p>
        </Container>
      </div>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <div>
            {submitted ? (
              <div className="rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-card)]">
                <CheckCircle2 className="size-8 text-brand-green" />
                <h2 className="mt-4 text-xl font-bold">Your request is ready to send</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  We opened WhatsApp with your repair details filled in. Press send there and we'll
                  reply to confirm. If WhatsApp didn't open, call{" "}
                  <a href={`tel:${BUSINESS.phoneTel}`} className="font-semibold text-foreground">
                    {BUSINESS.phoneDisplay}
                  </a>
                  .
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-6 rounded-xl border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-surface"
                >
                  Submit another request
                </button>
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
                <h2 className="text-lg font-bold">Repair request</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Fields marked with * are required.
                </p>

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
                    <input id="model" name="model" placeholder="e.g. iPhone 12, Tecno Spark 10" className={fieldClass} aria-invalid={!!errors.model} aria-describedby={errors.model ? "model-error" : undefined} />
                    {errors.model && <p id="model-error" className="mt-1.5 text-xs text-destructive">{errors.model}</p>}
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="issue" className="mb-1.5 block text-sm font-medium">Repair issue *</label>
                    <select id="issue" name="issue" className={fieldClass} aria-invalid={!!errors.issue} aria-describedby={errors.issue ? "issue-error" : undefined} defaultValue="">
                      <option value="" disabled>Select the issue</option>
                      {REPAIR_ISSUES.map((i) => <option key={i} value={i}>{i}</option>)}
                    </select>
                    {errors.issue && <p id="issue-error" className="mt-1.5 text-xs text-destructive">{errors.issue}</p>}
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="description" className="mb-1.5 block text-sm font-medium">Description</label>
                    <textarea id="description" name="description" rows={4} placeholder="Tell us what happened and when it started." className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                  </div>

                  <div>
                    <label htmlFor="name" className="mb-1.5 block text-sm font-medium">Your name *</label>
                    <input id="name" name="name" autoComplete="name" className={fieldClass} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} />
                    {errors.name && <p id="name-error" className="mt-1.5 text-xs text-destructive">{errors.name}</p>}
                  </div>

                  <div>
                    <label htmlFor="phone" className="mb-1.5 block text-sm font-medium">Phone number *</label>
                    <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="e.g. 020 000 0000" className={fieldClass} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "phone-error" : undefined} />
                    {errors.phone && <p id="phone-error" className="mt-1.5 text-xs text-destructive">{errors.phone}</p>}
                  </div>

                  <div>
                    <label htmlFor="date" className="mb-1.5 block text-sm font-medium">Preferred date</label>
                    <input id="date" name="date" type="date" className={fieldClass} />
                  </div>

                  <div>
                    <label htmlFor="photo" className="mb-1.5 block text-sm font-medium">Photo of the device (optional)</label>
                    <label htmlFor="photo" className="flex h-12 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-input px-4 text-sm text-muted-foreground transition-colors hover:bg-surface">
                      <Upload className="size-4" />
                      <span className="truncate">{fileName ?? "Choose an image"}</span>
                    </label>
                    <input
                      id="photo"
                      name="photo"
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="mt-7 w-full rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:w-auto"
                >
                  Send repair request
                </button>

                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  Sending opens WhatsApp with your details prepared so you can confirm in one tap.
                  Photos are attached in the chat. Online storage of repair requests is being added
                  next.
                </p>
              </form>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
              <h2 className="text-base font-semibold">Prefer to talk?</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Call or message us and describe the fault — we'll tell you what's likely involved.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <a href={`tel:${BUSINESS.phoneTel}`} className="rounded-xl bg-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground">
                  Call {BUSINESS.phoneDisplay}
                </a>
                <a href={whatsappLink("Hello iAURA Mobile, I have a repair enquiry.")} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-green px-4 py-3 text-sm font-semibold text-brand-green-foreground">
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">{BUSINESS.address}</p>
            </div>
            <PlaceholderNote>
              Repair pricing is not published yet. Costs are quoted after diagnostics.
            </PlaceholderNote>
          </aside>
        </div>
      </Section>

      <Section muted>
        <SectionHeading eyebrow="Process" title="How a repair works" />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.t} className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
              <span className="grid size-9 place-items-center rounded-xl bg-accent text-sm font-bold text-accent-foreground">
                {i + 1}
              </span>
              <h3 className="mt-4 text-base font-semibold">{s.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.d}</p>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
