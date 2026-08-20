import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — iAURA Mobile | Book a Repair in Sunyani" },
      {
        name: "description",
        content:
          "Book a repair or visit iAURA Mobile in Sunyani, Ghana. Find our location, opening hours, and WhatsApp us to get started on restoring your device.",
      },
      { property: "og:title", content: "Contact — iAURA Mobile" },
      {
        property: "og:description",
        content:
          "Book a repair or visit iAURA Mobile in Sunyani, Ghana. Find our location, opening hours, and WhatsApp us.",
      },
    ],
  }),
  component: ContactPage,
});

const hours = [
  { day: "Monday", time: "08:00 — 18:00" },
  { day: "Tuesday", time: "08:00 — 18:00" },
  { day: "Wednesday", time: "08:00 — 18:00" },
  { day: "Thursday", time: "08:00 — 18:00" },
  { day: "Friday", time: "08:00 — 18:00" },
  { day: "Saturday", time: "09:00 — 17:00" },
  { day: "Sunday", time: "Closed" },
];

const channels = [
  { label: "WhatsApp", value: "+233 20 000 0000", href: "https://wa.me/233200000000" },
  { label: "Call", value: "+233 20 000 0000", href: "tel:+233200000000" },
  { label: "Email", value: "hello@iaura.gh", href: "mailto:hello@iaura.gh" },
];

function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: "",
    device: "",
    issue: "",
    contact: "",
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
  }

  return (
    <div>
      {/* Header */}
      <section className="border-b border-border/60 hero-glow">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
            Contact
          </p>
          <h1 className="mt-4 max-w-2xl font-display text-4xl font-bold leading-[1.05] tracking-tight text-balance sm:text-5xl">
            Let's get your device
            <span className="font-serif font-normal italic text-primary"> back to life.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
            Walk in during opening hours, message us on WhatsApp, or drop a few details below and
            we'll reach out. Most express repairs are done in under an hour.
          </p>
        </div>
      </section>

      <section className="border-b border-border/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-2">
          {/* Form */}
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Request a repair
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Tell us about your device and the issue. We'll confirm a quote and time before any
              work begins.
            </p>

            {submitted ? (
              <div className="mt-8 rounded-2xl border border-primary/40 bg-primary/5 p-8 text-center">
                <div className="mx-auto grid size-12 place-items-center rounded-full bg-primary text-primary-foreground text-xl">
                  ✓
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold">Request received</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Thanks, {form.name || "there"}. We'll reach out shortly on {form.contact || "your contact"}.
                </p>
                <button
                  onClick={() => {
                    setSubmitted(false);
                    setForm({ name: "", device: "", issue: "", contact: "" });
                  }}
                  className="mt-5 text-sm font-semibold text-primary hover:opacity-80"
                >
                  Send another request
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    Your name
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                    placeholder="Kwame Mensah"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    Device
                  </label>
                  <input
                    required
                    value={form.device}
                    onChange={(e) => setForm({ ...form, device: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                    placeholder="e.g. iPhone 13, Samsung A54"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    What's the issue?
                  </label>
                  <textarea
                    required
                    value={form.issue}
                    onChange={(e) => setForm({ ...form, issue: e.target.value })}
                    rows={4}
                    className="mt-2 w-full resize-none rounded-xl border border-input bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                    placeholder="Cracked screen, won't charge, water damage..."
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    How can we reach you?
                  </label>
                  <input
                    required
                    value={form.contact}
                    onChange={(e) => setForm({ ...form, contact: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
                    placeholder="WhatsApp number or email"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.01] active:scale-95"
                >
                  Send request
                </button>
                <p className="text-center font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  No deposit · No obligation
                </p>
              </form>
            )}
          </div>

          {/* Location + channels + hours */}
          <div className="space-y-8">
            <div className="rounded-2xl border border-border bg-card p-6">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Visit the studio
              </p>
              <p className="mt-3 font-display text-lg font-semibold">Sunyani Central</p>
              <address className="mt-2 not-italic text-sm leading-relaxed text-muted-foreground">
                Sunyani Central District<br />
                Bono Region, Ghana
              </address>
              <a
                href="https://maps.google.com/?q=Sunyani+Central+Ghana"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:opacity-80"
              >
                Open in Google Maps →
              </a>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Reach us
              </p>
              <div className="mt-4 space-y-3">
                {channels.map((c) => (
                  <a
                    key={c.label}
                    href={c.href}
                    className="flex items-center justify-between rounded-xl border border-border px-4 py-3 transition-colors hover:border-primary/40"
                  >
                    <span className="text-sm text-muted-foreground">{c.label}</span>
                    <span className="text-sm font-medium text-foreground">{c.value}</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Opening hours
              </p>
              <div className="mt-4 space-y-px">
                {hours.map((h) => (
                  <div
                    key={h.day}
                    className="flex items-center justify-between border-b border-border/50 py-2.5 last:border-0"
                  >
                    <span className="text-sm text-foreground">{h.day}</span>
                    <span
                      className={`font-mono text-xs ${h.time === "Closed" ? "text-destructive" : "text-muted-foreground"}`}
                    >
                      {h.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WhatsApp CTA */}
      <section>
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 text-center sm:px-12">
            <div className="absolute -bottom-16 -right-16 size-56 rounded-full bg-white/10 blur-3xl" />
            <div className="relative">
              <h2 className="font-display text-3xl font-bold tracking-tight text-primary-foreground sm:text-4xl">
                Prefer to chat first?
              </h2>
              <p className="mx-auto mt-3 max-w-md text-primary-foreground/80">
                Message us on WhatsApp with a photo of the damage and we'll give you a quick quote.
              </p>
              <a
                href="https://wa.me/233200000000"
                className="mt-8 inline-flex items-center rounded-full bg-primary-foreground px-7 py-3.5 text-sm font-semibold text-primary transition-transform hover:scale-[1.02] active:scale-95"
              >
                Message on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
