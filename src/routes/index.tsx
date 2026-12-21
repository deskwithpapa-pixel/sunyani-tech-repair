import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Cable,
  Headphones,
  Headset,
  Package,
  ShieldCheck,
  Smartphone,
  Truck,
  Wrench,
} from "lucide-react";

import { Section, SectionHeading } from "@/components/site/Section";
import { Hero } from "@/components/site/Hero";
import { ProductGrid } from "@/components/site/ProductGrid";
import { BUSINESS, SERVICES } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "iAURA — Shop Smarter, Live Better." },
      {
        name: "description",
        content:
          "iAURA is a Ghanaian online shop based in Sunyani: phones, accessories, electronics and everyday products, delivered to you. Shop Smarter, Live Better.",
      },
      { property: "og:title", content: "iAURA — Shop Smarter, Live Better." },
      {
        property: "og:description",
        content:
          "Phones, accessories, electronics and everyday products from iAURA, Sunyani, Ghana.",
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
      title: "Track your order",
      text: <>Follow every order online, any time</>,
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
          eyebrow="Also from iAURA"
          title="More ways we can help"
          description="Accessories, devices, trade-in and phone repairs — handled by one team in Sunyani."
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
