import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, MessageCircle } from "lucide-react";
import { Container, PlaceholderNote, Section, SectionHeading } from "@/components/site/Section";
import { TradeInService } from "@/components/services/TradeInService";
import { BUSINESS, REPAIR_ISSUES, whatsappLink } from "@/lib/site";

const SERVICE_TABS = [
  { id: "repair", label: "Repair Device", emoji: "🛠️" },
  { id: "trade-in", label: "Trade-In / Swap", emoji: "🔄" },
  { id: "buy-sell", label: "Buy & Sell", emoji: "🏷️" },
] as const;

type ServiceTab = (typeof SERVICE_TABS)[number]["id"];

function isServiceTab(value: unknown): value is ServiceTab {
  return SERVICE_TABS.some((tab) => tab.id === value);
}

export const Route = createFileRoute("/services")({
  validateSearch: (search: Record<string, unknown>): { tab?: ServiceTab } => {
    const tab = search["tab"];
    return isServiceTab(tab) ? { tab } : {};
  },
  head: () => ({
    meta: [
      { title: "Services — Repairs, Trade-Ins & Device Resale | iAURA Mobile" },
      {
        name: "description",
        content:
          "Book a phone repair, trade in your old device, or sell your pre-owned phone with iAURA Mobile in Sunyani, Ghana.",
      },
      { property: "og:title", content: "Services | iAURA Mobile" },
      {
        property: "og:description",
        content: "Repairs, trade-ins and device resale handled by one team in Sunyani.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ServicesPage,
});

function ServicesPage() {
  const { tab } = Route.useSearch();
  const activeTab = tab ?? "repair";

  return (
    <>
      <div className="border-b border-border bg-surface">
        <Container className="py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground">
              Home
            </Link>{" "}
            <span aria-hidden="true">/</span> Services
          </nav>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
            Services for your device
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Repair a device, trade it in for something new, or sell it through iAURA Mobile. One
            team, one shop, and clear advice at every step.
          </p>
        </Container>
      </div>

      <Section className="pb-0 sm:pb-0">
        <div
          role="tablist"
          aria-label="Services"
          className="grid gap-2 rounded-2xl border border-border bg-card p-2 shadow-[var(--shadow-card)] sm:grid-cols-3"
        >
          {SERVICE_TABS.map((item) => {
            const active = activeTab === item.id;
            return (
              <Link
                key={item.id}
                id={`services-tab-${item.id}`}
                to="/services"
                search={{ tab: item.id }}
                replace
                role="tab"
                aria-selected={active}
                aria-controls={`services-panel-${item.id}`}
                className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-surface hover:text-foreground"
                }`}
              >
                <span aria-hidden="true">{item.emoji}</span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </Section>

      <div
        id={`services-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`services-tab-${activeTab}`}
      >
        {activeTab === "repair" ? <RepairServicePanel /> : null}
        {activeTab === "trade-in" ? <TradeInService /> : null}
        {activeTab === "buy-sell" ? <BuySellServicePanel /> : null}
      </div>
    </>
  );
}

function RepairServicePanel() {
  return (
    <>
      <Section className="pb-0 sm:pb-0">
        <SectionHeading
          eyebrow="Repair Device"
          title="Repairs done right in Sunyani"
          description="Screens, batteries, charging ports, water damage and diagnostics. We explain what needs fixing before any work starts."
          action={
            <Link
              to="/repairs"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Book a repair <ArrowRight className="size-4" />
            </Link>
          }
        />

        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
            <h3 className="text-lg font-bold">Common repairs we handle</h3>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {REPAIR_ISSUES.slice(0, 8).map((issue) => (
                <li key={issue} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand-green" />
                  {issue}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/repairs"
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Start a repair request
              </Link>
              <Link
                to="/track-repair"
                className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-surface"
              >
                Track a repair
              </Link>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
              <h3 className="text-base font-semibold">Prefer to talk?</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Call or message us and describe the fault — we'll tell you what's likely involved.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <a
                  href={`tel:${BUSINESS.phoneTel}`}
                  className="rounded-xl bg-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground"
                >
                  Call {BUSINESS.phoneDisplay}
                </a>
                <a
                  href={whatsappLink("Hello iAURA Mobile, I have a repair enquiry.")}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-green px-4 py-3 text-sm font-semibold text-brand-green-foreground"
                >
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
          {REPAIR_STEPS.map((step, index) => (
            <li
              key={step.title}
              className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
            >
              <span className="grid size-9 place-items-center rounded-xl bg-accent text-sm font-bold text-accent-foreground">
                {index + 1}
              </span>
              <h3 className="mt-4 text-base font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}

function BuySellServicePanel() {
  return (
    <>
      <Section className="pb-0 sm:pb-0">
        <SectionHeading
          eyebrow="Buy & Sell"
          title="Sell your device with confidence"
          description="Tell us what you're selling and the price you have in mind. Every device is inspected by our technicians in Sunyani before any deal is agreed."
          action={
            <Link
              to="/buy-sell"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Start a sell request <ArrowRight className="size-4" />
            </Link>
          }
        />

        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
            <h3 className="text-lg font-bold">What to include</h3>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {SELL_CHECKLIST.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand-green" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/buy-sell"
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Send device details
              </Link>
              <Link
                to="/shop"
                className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-surface"
              >
                Shop devices
              </Link>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">
              Looking to swap instead?{" "}
              <Link
                to="/services"
                search={{ tab: "trade-in" }}
                className="font-semibold text-primary hover:underline"
              >
                Use the Trade-In / Swap tab
              </Link>
              .
            </p>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
              <h3 className="text-base font-semibold">Prefer to talk?</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Send us a message with the device details and we'll guide you through the
                inspection.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <a
                  href={`tel:${BUSINESS.phoneTel}`}
                  className="rounded-xl border border-border px-4 py-3 text-center text-sm font-semibold transition-colors hover:bg-surface"
                >
                  Call {BUSINESS.phoneDisplay}
                </a>
                <a
                  href={whatsappLink("Hello iAURA Mobile, I want to sell my phone.")}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-green px-4 py-3 text-sm font-semibold text-brand-green-foreground"
                >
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
          {SELL_STEPS.map((step, index) => (
            <li
              key={step.title}
              className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
            >
              <span className="grid size-9 place-items-center rounded-xl bg-accent text-sm font-bold text-accent-foreground">
                {index + 1}
              </span>
              <h3 className="mt-4 text-base font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}

const REPAIR_STEPS = [
  {
    title: "Tell us the fault",
    text: "Send the device details and the issue through the form, WhatsApp or a call.",
  },
  {
    title: "Diagnostics",
    text: "We inspect the device and identify what actually needs replacing.",
  },
  {
    title: "You approve",
    text: "We share the assessment and cost. Nothing is repaired until you agree.",
  },
  {
    title: "Repair & collect",
    text: "We complete the work and let you know when it's ready for pickup.",
  },
];

const SELL_CHECKLIST = [
  "Device brand, model and storage",
  "Condition and any known faults",
  "Clear photos of the device",
  "The price you have in mind",
];

const SELL_STEPS = [
  {
    title: "Tell us about the device",
    text: "Brand, model, storage, condition and the price you have in mind.",
  },
  {
    title: "We review it",
    text: "Our team checks the details and contacts you to arrange an inspection.",
  },
  {
    title: "Inspection & payment",
    text: "We verify the device at our shop in Sunyani and agree the final deal in person.",
  },
];
