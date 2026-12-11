import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";
import { Container, Section, PlaceholderNote } from "@/components/site/Section";
import { submitContactMessage } from "@/lib/requests";
import { BUSINESS, whatsappLink } from "@/lib/site";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact iAURA Mobile — Sunyani, Ghana" },
      {
        name: "description",
        content:
          "Contact iAURA Mobile, opposite the YEA Office in Sunyani, Ghana. Call or WhatsApp +233 59 506 1092 for repairs, accessories and devices.",
      },
      { property: "og:title", content: "Contact iAURA Mobile" },
      {
        property: "og:description",
        content: "Call, WhatsApp or visit iAURA Mobile in Sunyani, Ghana.",
      },
    ],
  }),
  component: ContactPage,
});

type Errors = Partial<Record<"name" | "phone" | "message", string>>;

function ContactPage() {
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [waHref, setWaHref] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    const data = new FormData(e.currentTarget);
    const get = (k: string) => String(data.get(k) ?? "").trim();
    const next: Errors = {};
    if (!get("name")) next.name = "Enter your name.";
    if (!get("phone")) next.phone = "Enter a phone number.";
    if (get("message").length < 5) next.message = "Tell us a little more.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const composed = `Enquiry from the iAURA Mobile website:\nName: ${get("name")}\nPhone: ${get("phone")}\nMessage: ${get("message")}`;
    setSending(true);
    try {
      await submitContactMessage({
        name: get("name"),
        phone: get("phone"),
        message: get("message"),
      });
      setWaHref(whatsappLink(composed));
      setSent(true);
      toast.success("Message sent", {
        description: "We saved your enquiry and will get back to you shortly.",
      });
    } catch {
      toast.error("Couldn't send your message", {
        description: `Please check your connection and try again, or call ${BUSINESS.phoneDisplay}.`,
      });
    } finally {
      setSending(false);
    }
  }

  const fieldClass =
    "h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[invalid=true]:border-destructive";

  return (
    <>
      <div className="border-b border-border bg-surface">
        <Container className="py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground">Home</Link> <span aria-hidden="true">/</span> Contact
          </nav>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Contact us</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Call, message on WhatsApp, or walk into the shop in {BUSINESS.city}.
          </p>
        </Container>
      </div>

      <Section>
        <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
          <div className="space-y-4">
            <a href={`tel:${BUSINESS.phoneTel}`} className="flex items-start gap-4 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-lift)]">
              <Phone className="mt-0.5 size-5 text-primary" />
              <span>
                <span className="block text-sm font-semibold">Call us</span>
                <span className="mt-1 block text-sm text-muted-foreground">{BUSINESS.phoneDisplay}</span>
              </span>
            </a>
            <a href={whatsappLink()} target="_blank" rel="noreferrer" className="flex items-start gap-4 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-lift)]">
              <MessageCircle className="mt-0.5 size-5 text-brand-green" />
              <span>
                <span className="block text-sm font-semibold">WhatsApp</span>
                <span className="mt-1 block text-sm text-muted-foreground">Fastest way to reach us</span>
              </span>
            </a>
            <div className="flex items-start gap-4 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
              <MapPin className="mt-0.5 size-5 text-primary" />
              <span>
                <span className="block text-sm font-semibold">Visit the shop</span>
                <span className="mt-1 block text-sm text-muted-foreground">{BUSINESS.address}</span>
                <span className="mt-2 block text-xs text-muted-foreground">Opening hours: {BUSINESS.hours}</span>
              </span>
            </div>
            <div className="flex items-start gap-4 rounded-2xl border border-dashed border-border bg-surface p-6">
              <Mail className="mt-0.5 size-5 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                <span className="block font-semibold text-foreground">Email</span>
                <span className="mt-1 block">Placeholder — a verified business email address will be published here.</span>
              </span>
            </div>
          </div>

          <div>
            {sent ? (
              <div className="rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-card)]">
                <CheckCircle2 className="size-8 text-brand-green" />
                <h2 className="mt-4 text-xl font-bold">Message sent</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  Thanks for reaching out. We saved your enquiry and will get back to you shortly.
                  For a faster reply you can also continue on WhatsApp, or call{" "}
                  {BUSINESS.phoneDisplay}.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
                  >
                    Continue on WhatsApp
                  </a>
                  <button type="button" onClick={() => setSent(false)} className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold hover:bg-surface">
                    Write another message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
                <h2 className="text-lg font-bold">Send a message</h2>
                <div className="mt-6 space-y-5">
                  <div>
                    <label htmlFor="c-name" className="mb-1.5 block text-sm font-medium">Your name *</label>
                    <input id="c-name" name="name" autoComplete="name" className={fieldClass} aria-invalid={!!errors.name} />
                    {errors.name && <p className="mt-1.5 text-xs text-destructive">{errors.name}</p>}
                  </div>
                  <div>
                    <label htmlFor="c-phone" className="mb-1.5 block text-sm font-medium">Phone number *</label>
                    <input id="c-phone" name="phone" type="tel" autoComplete="tel" className={fieldClass} aria-invalid={!!errors.phone} />
                    {errors.phone && <p className="mt-1.5 text-xs text-destructive">{errors.phone}</p>}
                  </div>
                  <div>
                    <label htmlFor="c-message" className="mb-1.5 block text-sm font-medium">Message *</label>
                    <textarea id="c-message" name="message" rows={5} className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[invalid=true]:border-destructive" aria-invalid={!!errors.message} />
                    {errors.message && <p className="mt-1.5 text-xs text-destructive">{errors.message}</p>}
                  </div>
                </div>
                <button type="submit" disabled={sending} aria-busy={sending} className="mt-6 w-full rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60 sm:w-auto">
                  {sending ? "Sending…" : "Send message"}
                </button>
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  Your message is saved for our team, and you can follow up on WhatsApp for a
                  faster reply.
                </p>
              </form>
            )}
            <div className="mt-4">
              <PlaceholderNote>A map embed will be added once the exact shop coordinates are confirmed.</PlaceholderNote>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
