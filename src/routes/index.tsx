import { createFileRoute, Link } from "@tanstack/react-router";
import { PromoVideoBanner } from "@/components/site/PromoVideoBanner";
import {
  ArrowRight,
  BatteryCharging,
  Cable,
  ChevronRight,
  Headphones,
  Headset,
  MessageCircle,
  Package,
  Percent,
  Plug,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Truck,
  Wrench,
} from "lucide-react";

import { Container, Section, SectionHeading } from "@/components/site/Section";
import { HeroCarousel } from "@/components/site/HeroCarousel";
import { ProductGrid } from "@/components/site/ProductGrid";
import { BRANDS, BUSINESS, CATEGORY_SHORTCUTS, SERVICES, whatsappLink } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "iAURA — Shop Smarter, Live Better." },
      {
        name: "description",
        content:
          "Ghana's Premier E-Commerce Platform for Rare Tech Imports, Smart Innovations, and Fast Doorstep Delivery Across All 16 Regions — iAURA in Sunyani, Ghana: professional phone repairs, chargers, cases, earbuds, power banks, smartwatches and devices. Shop Smarter, Live Better.",
      },
      { property: "og:title", content: "iAURA — Shop Smarter, Live Better." },
      {
        property: "og:description",
        content:
          "Ghana's Premier E-Commerce Platform for Rare Tech Imports, Smart Innovations, and Fast Doorstep Delivery Across All 16 Regions. Professional phone repairs, quality accessories, devices and trusted mobile technology solutions in Sunyani, Ghana.",
      },
    ],
  }),
  component: HomePage,
});

/* -------------------------- Category shortcut row ------------------------ */

const SHORTCUT_ICONS = {
  smartphone: Smartphone,
  plug: Plug,
  cable: Cable,
  headphones: Headphones,
  "battery-charging": BatteryCharging,
  shield: Shield,
  sparkles: Sparkles,
  package: Package,
  percent: Percent,
} as const;

function CategoryShortcuts() {
  return (
    <div className="bg-surface px-3 pt-4 sm:px-6 lg:px-8 md:pt-6">
      <div className="relative mx-auto max-w-7xl rounded-2xl bg-background px-3 py-4 shadow-sm md:rounded-3xl md:px-6 md:py-8 md:shadow-[var(--shadow-card)]">
        <div className="grid grid-cols-4 gap-y-4 sm:grid-cols-5 lg:grid-cols-9 md:gap-y-6">
          {CATEGORY_SHORTCUTS.slice(0, 8).map((c) => {
            const Icon = SHORTCUT_ICONS[c.icon as keyof typeof SHORTCUT_ICONS] ?? Package;
            const isDeal = c.icon === "percent";
            const inner = (
              <>
                <span
                  className={`grid size-12 place-items-center rounded-full transition-all group-hover:-translate-y-0.5 group-hover:shadow-[var(--shadow-lift)] sm:size-16 md:size-20 ${
                    isDeal
                      ? "bg-destructive text-destructive-foreground"
                      : "bg-brand-green/15 text-primary"
                  }`}
                >
                  <Icon className="size-5 sm:size-6 md:size-7" />
                </span>
                <span className="max-w-16 text-[10px] font-semibold leading-tight text-center sm:max-w-20 sm:text-xs">{c.name}</span>
              </>
            );
            const className = "group flex flex-col items-center gap-1.5 text-center md:gap-2.5";
            return c.categorySlug ? (
              <Link
                key={c.name}
                to="/category/$slug"
                params={{ slug: c.categorySlug }}
                className={className}
              >
                {inner}
              </Link>
            ) : (
              <Link key={c.name} to={c.to} className={className}>
                {inner}
              </Link>
            );
          })}
        </div>
        <Link
          to="/shop"
          aria-label="See all categories"
          className="absolute -right-3 top-1/2 hidden size-9 -translate-y-1/2 place-items-center rounded-full border border-border bg-background shadow-[var(--shadow-card)] transition-colors hover:bg-surface lg:grid"
        >
          <ChevronRight className="size-4" />
        </Link>
      </div>
    </div>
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
          On orders from <span className="font-semibold text-brand-green">GH₵350</span>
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
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-green/15 text-brand-green">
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
      <HeroCarousel />
      <CategoryShortcuts />
      <div className="bg-surface px-4 sm:px-6 lg:px-8">
        <Container>
          <PromoVideoBanner className="mt-8" />
        </Container>
      </div>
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

      {/* Featured products */}
      <Section muted>
        <SectionHeading
          eyebrow="New in the shop"
          title="Latest arrivals"
          description="Our latest arrivals — genuine devices and accessories, with live prices and stock."
          action={
            <Link to="/shop" className="hidden text-sm font-semibold text-primary hover:underline md:inline">
              Browse the shop
            </Link>
          }
        />
        <ProductGrid filters={{ limit: 8 }} />
        <div className="mt-4 text-center md:hidden">
          <Link to="/shop" className="text-sm font-semibold text-primary hover:underline">
            Browse the shop
          </Link>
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
