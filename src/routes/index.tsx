import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BatteryCharging,
  Cable,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Headset,
  MessageCircle,
  Package,
  Percent,
  Phone,
  Plug,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Truck,
  Wrench,
} from "lucide-react";

import heroCollage from "@/assets/hero-collage.jpg";
import workshopImage from "@/assets/workshop.jpg";
import { Container, Section, SectionHeading, PlaceholderNote } from "@/components/site/Section";
import { ProductCard } from "@/components/site/ProductCard";
import {
  BRANDS,
  BUSINESS,
  CATEGORY_SHORTCUTS,
  FLASH_SALES,
  SAMPLE_PRODUCTS,
  SERVICES,
  formatGHS,
  whatsappLink,
} from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "iAURA Mobile — Phone Repairs & Accessories in Sunyani, Ghana" },
      {
        name: "description",
        content:
          "iAURA Mobile in Sunyani, Ghana: professional phone repairs, chargers, cases, earbuds, power banks, smartwatches and devices. Your Tech. Restored.",
      },
      { property: "og:title", content: "iAURA Mobile — Your Tech. Restored." },
      {
        property: "og:description",
        content:
          "Professional phone repairs, quality accessories, devices and trusted mobile technology solutions in Sunyani, Ghana.",
      },
    ],
  }),
  component: HomePage,
});

/* ------------------------------ Hero slider ------------------------------ */

const SLIDES = [
  {
    eyebrow: "iAURA Mobile · Sunyani",
    title: ["Your Tech.", "Restored."],
    text: "Professional phone repairs, quality accessories, devices, and trusted mobile technology solutions — all in one place.",
    primary: { label: "Book a Repair", to: "/repairs" as const },
    secondary: { label: "Shop Accessories", to: "/accessories" as const },
    image: heroCollage,
    alt: "Smartphone, wireless earbuds and accessories with green and purple accents",
  },
  {
    eyebrow: "In-house technicians",
    title: ["Cracked screen?", "We fix it."],
    text: "Screens, batteries, charging ports, water damage and board-level diagnostics — you approve the cost before any work starts.",
    primary: { label: "Book a Repair", to: "/repairs" as const },
    secondary: { label: "Track a Repair", to: "/track-repair" as const },
    image: workshopImage,
    alt: "Technician repairing a smartphone at the iAURA Mobile workshop",
  },
] as const;

function HeroSlider() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), 7000);
    return () => clearInterval(t);
  }, []);

  const slide = SLIDES[index];

  return (
    <div className="relative overflow-hidden bg-primary text-primary-foreground">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(60% 70% at 85% 20%, color-mix(in oklab, var(--brand-green) 45%, transparent), transparent 70%), radial-gradient(50% 60% at 10% 90%, color-mix(in oklab, var(--brand-green) 25%, transparent), transparent 70%)",
        }}
        aria-hidden="true"
      />
      <Container className="relative py-12 sm:py-16 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div key={index}>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="size-3.5 text-brand-green" />
              {slide.eyebrow}
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] text-balance sm:text-5xl lg:text-6xl">
              {slide.title[0]}{" "}
              <span className="text-brand-green">{slide.title[1]}</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-primary-foreground/85 sm:text-lg">
              {slide.text}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to={slide.primary.to}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-green px-6 py-3.5 text-sm font-bold text-brand-green-foreground shadow-[var(--shadow-card)] transition-transform hover:scale-[1.01] active:scale-[0.99]"
              >
                {slide.primary.label}
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to={slide.secondary.to}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold transition-colors hover:bg-white/20"
              >
                {slide.secondary.label}
              </Link>
            </div>
            <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-primary-foreground/75">
              <span>📍 {BUSINESS.address}</span>
              <a href={`tel:${BUSINESS.phoneTel}`} className="inline-flex items-center gap-1.5 font-semibold text-primary-foreground">
                <Phone className="size-3.5 text-brand-green" /> {BUSINESS.phoneDisplay}
              </a>
            </p>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-brand-green/20 blur-3xl" aria-hidden="true" />
            <img
              key={slide.image}
              src={slide.image}
              alt={slide.alt}
              width={1440}
              height={1088}
              className="relative w-full rounded-3xl border border-white/15 object-cover shadow-[var(--shadow-lift)]"
            />
          </div>
        </div>

        {/* Slider controls */}
        <div className="mt-10 flex items-center justify-between">
          <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
            {SLIDES.map((s, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-2 rounded-full transition-all ${
                  i === index ? "w-8 bg-brand-green" : "w-2 bg-white/30 hover:bg-white/50"
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => setIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length)}
              className="grid size-9 place-items-center rounded-full border border-white/25 transition-colors hover:bg-white/10"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => setIndex((i) => (i + 1) % SLIDES.length)}
              className="grid size-9 place-items-center rounded-full border border-white/25 transition-colors hover:bg-white/10"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </Container>
    </div>
  );
}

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
    <Section className="!pb-8">
      <div className="grid grid-cols-3 gap-y-6 sm:grid-cols-5 lg:grid-cols-9">
        {CATEGORY_SHORTCUTS.map((c) => {
          const Icon = SHORTCUT_ICONS[c.icon as keyof typeof SHORTCUT_ICONS] ?? Package;
          const isDeal = c.icon === "percent";
          return (
            <Link
              key={c.name}
              to={c.to}
              className="group flex flex-col items-center gap-2.5 text-center"
            >
              <span
                className={`grid size-16 place-items-center rounded-full border transition-all group-hover:-translate-y-0.5 group-hover:shadow-[var(--shadow-lift)] ${
                  isDeal
                    ? "border-brand-green bg-brand-green/10 text-primary"
                    : "border-border bg-card text-primary"
                }`}
              >
                <Icon className="size-6" />
              </span>
              <span className="text-xs font-semibold leading-tight">{c.name}</span>
            </Link>
          );
        })}
      </div>
    </Section>
  );
}

/* ------------------------------ Flash sales ------------------------------ */

function useCountdown() {
  // Counts down to the next local midnight; placeholder until real sale events exist.
  const [left, setLeft] = useState({ h: "00", m: "00", s: "00" });
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(24, 0, 0, 0);
      const diff = Math.max(0, end.getTime() - now.getTime());
      const h = Math.floor(diff / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1000);
      setLeft({
        h: String(h).padStart(2, "0"),
        m: String(m).padStart(2, "0"),
        s: String(s).padStart(2, "0"),
      });
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  return left;
}

function FlashCard({ item }: { item: (typeof FLASH_SALES)[number] }) {
  return (
    <Link
      to="/shop"
      className="group w-40 shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-lift)] sm:w-48"
    >
      <div className="relative aspect-square overflow-hidden bg-surface">
        <img
          src={item.image}
          alt={item.name}
          loading="lazy"
          width={400}
          height={400}
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute left-2 top-2 rounded-md bg-brand-green px-1.5 py-0.5 text-[10px] font-bold text-brand-green-foreground">
          -{item.discount}%
        </span>
      </div>
      <div className="p-3">
        <p className="truncate text-sm font-semibold">{item.name}</p>
        <p className="mt-1 text-sm font-bold text-primary">{formatGHS(item.price)}</p>
        <p className="text-xs text-muted-foreground line-through">{formatGHS(item.oldPrice)}</p>
        <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
          <Star className="size-3 fill-brand-green text-brand-green" />
          {item.rating} ({item.reviews})
        </p>
      </div>
    </Link>
  );
}

function FlashSales() {
  const { h, m, s } = useCountdown();
  return (
    <Section muted>
      <div className="rounded-3xl border border-border bg-card shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Percent className="size-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold sm:text-xl">Flash Sales</h2>
              <p className="text-xs text-muted-foreground">Sample deals — real offers coming soon</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground">Ends in</span>
            {[h, m, s].map((v, i) => (
              <span key={i} className="flex items-center gap-2">
                <span className="rounded-lg bg-primary px-2.5 py-1.5 font-mono text-sm font-bold text-primary-foreground">
                  {v}
                </span>
                {i < 2 ? <span className="font-bold text-primary">:</span> : null}
              </span>
            ))}
            <Link
              to="/shop"
              className="ml-2 hidden items-center gap-1 text-sm font-semibold text-primary hover:underline sm:inline-flex"
            >
              See all <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
        <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 py-5 sm:px-7">
          {FLASH_SALES.map((item) => (
            <FlashCard key={item.id} item={item} />
          ))}
        </div>
      </div>
      <div className="mt-4">
        <PlaceholderNote>
          Flash sale products, prices, ratings and discounts are samples for layout only. Real
          offers are added once inventory is loaded into the database.
        </PlaceholderNote>
      </div>
    </Section>
  );
}

/* ------------------------------ Trust strip ------------------------------ */

const TRUST_ICONS = { truck: Truck, "shield-check": ShieldCheck, headset: Headset } as const;

function TrustStrip() {
  return (
    <div className="border-y border-border bg-surface">
      <Container className="grid gap-6 py-6 sm:grid-cols-3">
        {(await-import-placeholder as never as typeof import("@/lib/site").TRUST_BADGES) && null}
      </Container>
    </div>
  );
}

/* --------------------------------- Page ---------------------------------- */

const SERVICE_ICONS = { wrench: Wrench, cable: Cable, smartphone: Smartphone, repeat: Package };

function HomePage() {
  const featured = SAMPLE_PRODUCTS.slice(0, 8);

  return (
    <>
      <HeroSlider />
      <CategoryShortcuts />
      <FlashSales />

      {/* Trust strip */}
      <div className="border-b border-border bg-surface">
        <Container className="grid gap-6 py-8 sm:grid-cols-3">
          {[
            { icon: Truck, title: "Delivery in Sunyani", text: "Ask us for delivery options" },
            { icon: ShieldCheck, title: "Repair warranty", text: "Confirm cover at drop-off" },
            { icon: Headset, title: "Talk to a human", text: "Call or WhatsApp us any day" },
          ].map((t) => (
            <div key={t.title} className="flex gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-background text-primary">
                <t.icon className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">{t.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{t.text}</p>
              </div>
            </div>
          ))}
        </Container>
      </div>

      {/* Services */}
      <Section>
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
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.description}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                  Learn more <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </Section>

      {/* Featured products */}
      <Section muted>
        <SectionHeading
          eyebrow="Catalog preview"
          title="Featured products"
          description="Sample listings shown while the real inventory is being prepared. Prices and stock will be published once verified."
          action={
            <Link to="/shop" className="text-sm font-semibold text-primary hover:underline">
              Browse the shop
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </Section>

      {/* Repair CTA */}
      <Section>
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
                href={whatsappLink("Hello iAURA Mobile, I'd like to book a phone repair.")}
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
      <Section muted>
        <SectionHeading
          align="center"
          eyebrow="Devices"
          title="Brands we support"
          description="Common brands we work with. Brand names are used for identification only — iAURA Mobile is an independent repair service."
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
      <Section>
        <div className="rounded-3xl border border-border bg-card px-6 py-12 text-center shadow-[var(--shadow-card)] sm:px-12">
          <h2 className="text-2xl font-bold text-balance sm:text-3xl">
            Visit us in {BUSINESS.city} — {BUSINESS.tagline}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {BUSINESS.address}. Walk in, call, or message us on WhatsApp and we'll take it from there.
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
