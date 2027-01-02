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
import { useCategoryOptions } from "@/lib/catalog";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "iAura — Shop Smarter, Live Better." },
      {
        name: "description",
        content:
          "iAura is a Ghanaian online shop for home, kitchen, beauty, fashion, electronics and more, delivered to you. Shop Smarter, Live Better.",
      },
      { property: "og:title", content: "iAura — Shop Smarter, Live Better." },
      {
        property: "og:description",
        content:
          "Home, kitchen, beauty, fashion, electronics and more from iAura, a Ghanaian online shop.",
      },
    ],
  }),
  component: HomePage,
});

/* ------------------------ Delivery strip + categories --------------------- */

const CHIP_TONES = [
  "bg-primary text-primary-foreground",
  "bg-brand-green text-brand-green-foreground",
  "bg-slate-950 text-white",
  "bg-accent text-accent-foreground",
  "bg-brand-purple/80 text-white",
  "bg-background text-foreground",
] as const;

function DeliveryStrip() {
  return (
    <div className="bg-primary text-primary-foreground">
      <div className="mx-auto flex max-w-7xl flex-wrap justify-center gap-x-8 gap-y-1 px-4 py-2.5 text-center text-xs font-medium sm:text-sm">
        <span>Free delivery in Accra, Kumasi and Sunyani from GH₵350</span>
        <span>GH₵20 below that</span>
        <span className="hidden sm:inline">Nationwide delivery calculated and added on</span>
      </div>
    </div>
  );
}

/** Slim, swipeable category row. Sticks under the 56px mobile header. */
function CategoryChips() {
  const { categories } = useCategoryOptions();
  const chips = categories.slice(0, 10).map((c, i) => ({ name: c.name, slug: c.slug, tone: CHIP_TONES[i % CHIP_TONES.length]! }));
  if (chips.length === 0) return null;
  return (
    <nav
      aria-label="Shop by category"
      className="sticky top-14 z-40 border-b border-border bg-surface/95 backdrop-blur md:static"
    >
      <div className="mx-auto max-w-7xl">
        <ul className="flex gap-2.5 overflow-x-auto px-4 py-3 [scrollbar-width:none] sm:px-6 lg:px-8 [&::-webkit-scrollbar]:hidden">
          {chips.map((c) => (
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
      title: "Free delivery",
      text: (
        <>
          Accra, Kumasi & Sunyani from <span className="font-semibold text-primary">GH₵350</span>
        </>
      ),
    },
    {
      icon: ShieldCheck,
      title: "Track your order",
      text: <>Follow every order online, any time</>,
    },
    { icon: Headset, title: "Mon–Sat support", text: <>{BUSINESS.supportHours}</> },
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
          eyebrow="Also from iAura"
          title="More ways we can help"
          description="Accessories, devices, trade-in and phone repairs — handled by one team."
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
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-primary">Live well. Shop iAura.</p>
          <h2 className="text-2xl font-bold text-balance sm:text-3xl">
            Questions? We are a message away.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Call, or message us on WhatsApp, and we'll take it from there.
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
              Contact us
            </Link>
          </div>
        </div>
      </Section>
    </>
  );
}
