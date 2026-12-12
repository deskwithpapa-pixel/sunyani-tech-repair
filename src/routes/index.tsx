import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Cable,
  Headphones,
  Headset,
  MessageCircle,
  Package,
  ShieldCheck,
  Smartphone,
  Truck,
  Wrench,
} from "lucide-react";

import { Section, SectionHeading } from "@/components/site/Section";
import { Hero } from "@/components/site/Hero";
import { ProductGrid } from "@/components/site/ProductGrid";
import { BRANDS, BUSINESS, SERVICES, whatsappLink } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "iAURA — Shop Smarter, Live Better." },
      {
        name: "description",
        content:
          "iAURA in Sunyani, Ghana: phones, chargers, cases, earbuds, power banks, smartwatches and accessories, plus professional phone repairs. Shop Smarter, Live Better.",
      },
      { property: "og:title", content: "iAURA — Shop Smarter, Live Better." },
      {
        property: "og:description",
        content: "Phones, accessories and professional phone repairs in Sunyani, Ghana.",
      },
    ],
  }),
  component: HomePage,
});

/* ------------------------ Delivery strip + categories --------------------- */

const CHIPS = [
  { name: "Smartphones", slug: "smartphones", tone: "bg-primary text-primary-foreground" },
  {
    name: "Earbuds & Headphones",
    slug: "earbuds",
    tone: "bg-brand-green text-brand-green-foreground",
  },
  { name: "Power Banks", slug: "power-banks", tone: "bg-slate-950 text-white" },
  { name: "Smartwatches", slug: "smartwatches", tone: "bg-accent text-accent-foreground" },
  { name: "Chargers & Cables", slug: "chargers-cables", tone: "bg-brand-purple/80 text-white" },
  { name: "Accessories", slug: "accessories", tone: "bg-background text-foreground" },
] as const;

function DeliveryStrip() {
  return (
    <div className="bg-primary text-primary-foreground">
      <div className="mx-auto flex max-w-7xl flex-wrap justify-center gap-x-8 gap-y-1 px-4 py-2.5 text-center text-xs font-medium sm:text-sm">
        <span>Free delivery in Sunyani and Accra from GH₵350</span>
        <span>GH₵20 below that</span>
        <span className="hidden sm:inline">Nationwide delivery calculated and added on</span>
      </div>
    </div>
  );
}

/** Slim, swipeable category row. Sticks under the 56px mobile header. */
function CategoryChips() {
  return (
    <nav
      aria-label="Shop by category"
      className="sticky top-14 z-40 border-b border-border bg-surface/95 backdrop-blur md:static"
    >
      <div className="mx-auto max-w-7xl">
        <ul className="flex gap-2.5 overflow-x-auto px-4 py-3 [scrollbar-width:none] sm:px-6 lg:px-8 [&::-webkit-scrollbar]:hidden">
          {CHIPS.map((c) => (
            <li key={c.slug} className="shrink-0">
              <Link
                to="/category/$slug"
                params={{ slug: c.slug }}
                className={`inline-flex items-center whitespace-nowrap rounded-full border border-primary/20 px-4 py-2.5 text-sm font-semibold transition-transform hover:-translate-y-0.5 ${c.tone}`}
              >
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

/* ------------------------------ Trust strip ------------------------------ */

function TrustStrip() {
  const items = [
    {
      icon: Truck,
      title: "Free Sunyani & Accra Delivery",
      text: (
        <>
          On orders from <span className="font-semibold text-primary">GH₵350</span>
        </>
      ),
    },
    {
      icon: ShieldCheck,
      title: "Repair warranty",
      text: <>Cover confirmed with you at drop-off</>,
    },
    { icon: Headset, title: "Mon–Sat support", text: <>{BUSINESS.hours}</> },
  ];
  return (
    <div className="hidden bg-surface px-4 py-6 sm:px-6 lg:px-8 md:block">
      <div className="mx-auto grid max-w-7xl gap-6 rounded-3xl bg-background px-6 py-8 shadow-[var(--shadow-card)] sm:grid-cols-3">
        {items.map((t) => (
          <div key={t.title} className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-purple-soft text-primary">
              <t.icon className="size-6" />
            </span>
            <div>
              <p className="text-sm font-bold">{t.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{t.text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------- Page ---------------------------------- */

const SERVICE_ICONS = { wrench: Wrench, cable: Cable, smartphone: Smartphone, repeat: Package };

function HomePage() {
  return (
    <>
      <Hero />
      <DeliveryStrip />
      <CategoryChips />
      {/* Products first: they are the point of the page */}
      <Section muted className="!pt-6 md:!pt-10">
        <SectionHeading
          eyebrow="New in the store"
          title="Latest arrivals"
          description="Live prices and stock."
          action={
            <Link to="/shop" className="text-sm font-semibold text-primary hover:underline">
              View all
            </Link>
          }
        />
        <ProductGrid filters={{ limit: 8 }} />
      </Section>

      <TrustStrip />

      {/* Services */}
      <Section className="hidden md:block">
        <SectionHeading
          eyebrow="What we do"
          title="Services built around your device"
          description="Repairs, accessories and devices — handled by one team in Sunyani."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => {
            const Icon = SERVICE_ICONS[s.icon];
            return (
              <Link
                key={s.title}
                to={s.to}
                className="group rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-lift)]"
              >
                <span className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {s.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                  Learn more{" "}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </Section>

      {/* Repair CTA */}
      <Section className="hidden md:block">
        <div className="brand-gradient overflow-hidden rounded-3xl px-6 py-12 text-primary-foreground sm:px-12">
          <div className="flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold text-balance sm:text-3xl">
                Cracked screen? Battery fading? Book a repair.
              </h2>
              <p className="mt-3 text-sm leading-relaxed opacity-90 sm:text-base">
                Tell us the device and the issue. We'll confirm the assessment and timeline before
                any work starts. No payment is taken online.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                to="/repairs"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-background px-6 py-3.5 text-sm font-semibold text-foreground"
              >
                Book a Repair <ArrowRight className="size-4" />
              </Link>
              <a
                href={whatsappLink("Hello iAURA, I'd like to book a phone repair.")}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-green px-6 py-3.5 text-sm font-semibold text-brand-green-foreground"
              >
                <MessageCircle className="size-4" /> WhatsApp us
              </a>
            </div>
          </div>
        </div>
      </Section>

      {/* Brands */}
      <Section muted className="hidden md:block">
        <SectionHeading
          align="center"
          eyebrow="Devices"
          title="Brands we support"
          description="Common brands we work with. Brand names are used for identification only — iAURA is an independent repair service."
        />
        <div className="flex flex-wrap justify-center gap-2.5">
          {BRANDS.map((b) => (
            <span
              key={b}
              className="rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-muted-foreground"
            >
              {b}
            </span>
          ))}
        </div>
      </Section>

      {/* Final CTA */}
      <Section className="hidden md:block">
        <div className="rounded-3xl border border-border bg-card px-6 py-12 text-center shadow-[var(--shadow-card)] sm:px-12">
          <h2 className="text-2xl font-bold text-balance sm:text-3xl">
            Visit us in {BUSINESS.city} — {BUSINESS.tagline}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {BUSINESS.address}. Walk in, call, or message us on WhatsApp and we'll take it from
            there.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <a
              href={`tel:${BUSINESS.phoneTel}`}
              className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground"
            >
              Call {BUSINESS.phoneDisplay}
            </a>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center rounded-xl border border-border px-6 py-3.5 text-sm font-semibold transition-colors hover:bg-surface"
            >
              Get directions
            </Link>
          </div>
        </div>
      </Section>
    </>
  );
}
