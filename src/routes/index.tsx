import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PromoVideoBanner } from "@/components/site/PromoVideoBanner";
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
  Zap,
} from "lucide-react";

import heroCollage from "@/assets/hero-collage.jpg";
import workshopImage from "@/assets/workshop.jpg";
import { Container, Section, SectionHeading, PlaceholderNote } from "@/components/site/Section";
import { ProductGrid } from "@/components/site/ProductGrid";
import {
  BRANDS,
  BUSINESS,
  CATEGORY_SHORTCUTS,
  FLASH_SALES,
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
    eyebrow: "REPAIR • BUY • SELL",
    title: ["Your Tech.", "Restored."],
    text: "Phone repairs, smartphones and accessories you can trust in Sunyani.",
    primary: { label: "Book a Repair", to: "/repairs" as const },
    secondary: { label: "Shop Now", to: "/shop" as const },
    image: heroCollage,
    alt: "Purple smartphone, wireless earbuds, smartwatch and power bank",
  },
  {
    eyebrow: "IN-HOUSE TECHNICIANS",
    title: ["Cracked screen?", "We fix it."],
    text: "Screens, batteries, charging ports and water damage — you approve the cost before any work starts.",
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

  const slide = SLIDES[index] ?? SLIDES[0];

  return (
    <div className="bg-surface px-4 pt-6 sm:px-6 lg:px-8">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-background shadow-[var(--shadow-card)]">
        {/* Floating brand shapes */}
        <div
          className="pointer-events-none absolute -left-16 -top-16 size-48 rounded-full bg-brand-green/20 blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-[38%] top-10 size-24 rounded-full bg-brand-green/70"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-[30%] bottom-8 size-28 rounded-full bg-primary/70"
          aria-hidden="true"
        />

        {/* Edge arrows */}
        <button
          type="button"
          aria-label="Previous slide"
          onClick={() => setIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length)}
          className="absolute left-4 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-brand-green text-brand-green-foreground shadow-[var(--shadow-card)] transition-transform hover:scale-105"
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          aria-label="Next slide"
          onClick={() => setIndex((i) => (i + 1) % SLIDES.length)}
          className="absolute right-4 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-brand-green text-brand-green-foreground shadow-[var(--shadow-card)] transition-transform hover:scale-105"
        >
          <ChevronRight className="size-5" />
        </button>

        <div className="grid items-center gap-8 px-6 py-10 sm:px-12 lg:grid-cols-2 lg:gap-12 lg:py-16">
          <div key={index} className="relative">
            <p className="text-sm font-bold uppercase tracking-wider text-brand-green">
              {slide.eyebrow}
            </p>
            <h1 className="mt-4 font-display text-5xl font-extrabold leading-[1.05] text-balance sm:text-6xl lg:text-7xl">
              {slide.title[0]}
              <br />
              <span className="text-primary">{slide.title[1]}</span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">
              {slide.text}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={slide.primary.to}
                className="inline-flex items-center gap-2 rounded-full bg-brand-green px-6 py-3.5 text-sm font-bold text-brand-green-foreground shadow-[var(--shadow-card)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                {slide.primary.label}
                <span className="grid size-6 place-items-center rounded-full bg-brand-green-foreground/20">
                  <ArrowRight className="size-3.5" />
                </span>
              </Link>
              <Link
                to={slide.secondary.to}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-6 py-3.5 text-sm font-semibold transition-colors hover:bg-surface"
              >
                {slide.secondary.label}
                <ArrowRight className="size-4 text-primary" />
              </Link>
            </div>
            {/* Dots */}
            <div className="mt-10 flex items-center gap-2" role="tablist" aria-label="Hero slides">
              {SLIDES.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Slide ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={`size-2.5 rounded-full transition-all ${
                    i === index ? "bg-brand-green ring-2 ring-brand-green/30" : "bg-input"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="relative">
            <img
              key={slide.image}
              src={slide.image}
              alt={slide.alt}
              width={1440}
              height={1088}
              className="relative w-full rounded-2xl object-cover"
            />
            {index === 0 ? (
              <div className="absolute -right-2 -top-2 flex flex-col items-center rounded-full bg-primary px-6 py-5 text-center text-primary-foreground shadow-[var(--shadow-lift)] sm:-right-4 sm:-top-4">
                <span className="text-[10px] font-bold uppercase tracking-widest">Up to</span>
                <span className="font-display text-2xl font-extrabold leading-none sm:text-3xl">50%</span>
                <span className="text-[10px] font-bold uppercase tracking-widest">Off</span>
                <span className="mt-1.5 rounded-md bg-ink px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary-foreground">
                  Limited time
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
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
    <div className="bg-surface px-4 pt-6 sm:px-6 lg:px-8">
      <div className="relative mx-auto max-w-7xl rounded-3xl bg-background px-6 py-8 shadow-[var(--shadow-card)]">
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
                  className={`grid size-16 place-items-center rounded-full transition-all group-hover:-translate-y-0.5 group-hover:shadow-[var(--shadow-lift)] sm:size-20 ${
                    isDeal
                      ? "bg-destructive text-destructive-foreground"
                      : "bg-brand-green/15 text-primary"
                  }`}
                >
                  <Icon className="size-7" />
                </span>
                <span className="max-w-20 text-xs font-semibold leading-tight">{c.name}</span>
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
      className="group w-48 shrink-0 snap-start rounded-2xl bg-background p-3 transition-shadow hover:shadow-[var(--shadow-lift)] sm:w-56"
    >
      <div className="relative aspect-square overflow-hidden rounded-xl bg-surface">
        <img
          src={item.image}
          alt={item.name}
          loading="lazy"
          width={400}
          height={400}
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute right-2 top-2 rounded-md bg-brand-green/85 px-1.5 py-0.5 text-[10px] font-bold text-brand-green-foreground">
          -{item.discount}%
        </span>
      </div>
      <div className="pt-3">
        <p className="truncate text-sm font-semibold">{item.name}</p>
        <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
          <Star className="size-3 fill-amber-400 text-amber-400" />
          {item.rating} ({item.reviews})
        </p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className="whitespace-nowrap text-base font-bold">{formatGHS(item.price)}</span>
          <span className="whitespace-nowrap text-xs text-muted-foreground line-through">
            {formatGHS(item.oldPrice)}
          </span>
        </p>
      </div>
    </Link>
  );
}

function FlashSales() {
  const { h, m, s } = useCountdown();
  return (
    <div className="bg-surface px-4 pt-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 rounded-3xl bg-background p-4 shadow-[var(--shadow-card)] sm:p-5 lg:flex-row">
          {/* Countdown card */}
          <div className="flex shrink-0 flex-col items-center justify-center gap-4 rounded-2xl bg-primary px-6 py-8 text-center text-primary-foreground lg:w-56">
            <p className="flex items-center gap-2 font-display text-xl font-bold">
              <Zap className="size-5 fill-brand-green text-brand-green" />
              Flash Sales
            </p>
            <div className="flex items-start gap-1.5">
              {[
                { v: h, l: "Hrs" },
                { v: m, l: "Mins" },
                { v: s, l: "Secs" },
              ].map((u, i) => (
                <div key={u.l} className="flex items-start gap-1.5">
                  <div className="flex w-11 flex-col items-center">
                    <span className="font-mono text-2xl font-bold leading-none">{u.v}</span>
                    <span className="mt-2 text-[10px] font-semibold uppercase tracking-widest text-primary-foreground/70">
                      {u.l}
                    </span>
                  </div>
                  {i < 2 ? (
                    <span className="font-mono text-2xl font-bold leading-none text-brand-green">:</span>
                  ) : null}
                </div>
              ))}
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-white/10"
            >
              View All <ArrowRight className="size-4" />
            </Link>
          </div>

          {/* Product rail */}
          <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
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
      </div>
    </div>
  );
}

/* ------------------------------ Trust strip ------------------------------ */

function TrustStrip() {
  const items = [
    {
      icon: Truck,
      title: "Free Delivery",
      text: <>On orders over <span className="font-semibold text-brand-green">GH₵200</span></>,
    },
    { icon: ShieldCheck, title: "1 Month Warranty", text: <>On all our products</> },
    { icon: Headset, title: "24/7 Support", text: <>We're always here to help</> },
  ];
  return (
    <div className="bg-surface px-4 py-6 sm:px-6 lg:px-8">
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
      <HeroSlider />
      <div className="bg-surface px-4 sm:px-6 lg:px-8">
        <Container>
          <PromoVideoBanner className="mt-8" />
        </Container>
      </div>
      <CategoryShortcuts />
      <FlashSales />
      <TrustStrip />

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
        <ProductGrid filters={{ limit: 8 }} />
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
