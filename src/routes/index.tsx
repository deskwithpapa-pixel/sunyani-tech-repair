import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Cable,
  Clock,
  MapPin,
  MessageCircle,
  Repeat,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wrench,
} from "lucide-react";

import heroImage from "@/assets/hero-devices.jpg";
import { Container, Section, SectionHeading, PlaceholderNote } from "@/components/site/Section";
import { ProductCard } from "@/components/site/ProductCard";
import {
  BLOG_POSTS,
  BRANDS,
  BUSINESS,
  CATEGORIES,
  SAMPLE_PRODUCTS,
  SERVICES,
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

const SERVICE_ICONS = { wrench: Wrench, cable: Cable, smartphone: Smartphone, repeat: Repeat };

function Hero() {
  return (
    <div className="relative overflow-hidden border-b border-border">
      <div className="aura-glow absolute inset-0" aria-hidden="true" />
      <Container className="relative py-14 sm:py-20 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1 text-xs font-semibold">
              <Sparkles className="size-3.5 text-brand-green" />
              Mobile technology studio · {BUSINESS.city}
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] text-balance sm:text-5xl lg:text-6xl">
              Your Tech.{" "}
              <span className="bg-gradient-to-r from-primary to-brand-green bg-clip-text text-transparent">
                Restored.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Professional phone repairs, quality accessories, devices, and trusted mobile
              technology solutions — all in one place.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/repairs"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-card)] transition-transform hover:scale-[1.01] active:scale-[0.99]"
              >
                Book a Repair
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/accessories"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 py-3.5 text-sm font-semibold transition-colors hover:bg-surface"
              >
                Shop Accessories
              </Link>
            </div>
            <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5 text-primary" /> {BUSINESS.address}
              </span>
              <a
                href={`tel:${BUSINESS.phoneTel}`}
                className="inline-flex items-center gap-1.5 font-semibold text-foreground"
              >
                {BUSINESS.phoneDisplay}
              </a>
            </p>
          </div>

          <div className="relative">
            <div className="brand-gradient absolute -inset-3 rounded-[2rem] opacity-15 blur-2xl" aria-hidden="true" />
            <img
              src={heroImage}
              alt="Smartphone, wireless earbuds and a charging cable on a clean studio background"
              width={1440}
              height={1088}
              className="relative w-full rounded-3xl border border-border bg-surface object-cover shadow-[var(--shadow-lift)]"
            />
          </div>
        </div>
      </Container>
    </div>
  );
}

const TRUST = [
  { icon: Wrench, title: "Skilled technicians", text: "Repairs handled in-house with careful diagnostics." },
  { icon: ShieldCheck, title: "Honest assessment", text: "You approve the work before anything is done." },
  { icon: Clock, title: "Clear turnaround", text: "You get a realistic timeline when you drop off." },
  { icon: MapPin, title: "Easy to find", text: BUSINESS.address },
];

function HomePage() {
  const featured = SAMPLE_PRODUCTS.slice(0, 8);

  return (
    <>
      <Hero />

      {/* Trust indicators */}
      <div className="border-b border-border bg-surface">
        <Container className="grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map((t) => (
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

      {/* Featured categories */}
      <Section muted>
        <SectionHeading
          eyebrow="Shop by category"
          title="Featured categories"
          action={
            <Link to="/shop" className="text-sm font-semibold text-primary hover:underline">
              View all categories
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              to="/shop"
              className="rounded-2xl border border-border bg-card p-5 text-center shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-lift)]"
            >
              <span className="text-3xl" aria-hidden="true">{c.emoji}</span>
              <p className="mt-3 text-sm font-semibold">{c.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">{c.description}</p>
            </Link>
          ))}
        </div>
      </Section>

      {/* Featured products */}
      <Section>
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
        <div className="mt-6">
          <PlaceholderNote>
            All products above are clearly labelled samples. Real products, prices and photos are
            added once the catalog is loaded into the database.
          </PlaceholderNote>
        </div>
      </Section>

      {/* Repair booking CTA */}
      <Section muted>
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

      {/* Why choose iAURA */}
      <Section>
        <SectionHeading
          eyebrow="Why iAURA"
          title="Why choose iAURA Mobile"
          description="A single, dependable place for repairs, accessories and devices in Sunyani."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: BadgeCheck, t: "One place for everything", d: "Repairs, accessories and devices under one roof — no running between shops." },
            { icon: ShieldCheck, t: "Careful, transparent work", d: "We explain the fault, the options and the cost before we start." },
            { icon: Sparkles, t: "Quality accessories", d: "Chargers, cables, cases, earbuds and power banks selected for durability." },
            { icon: Clock, t: "Respect for your time", d: "Realistic turnaround estimates and updates on your repair." },
            { icon: MapPin, t: "Local and reachable", d: `${BUSINESS.address}. Call or WhatsApp ${BUSINESS.phoneDisplay}.` },
            { icon: Repeat, t: "Growing with you", d: "Trade-in, buy & sell and online ordering are on the roadmap." },
          ].map((i) => (
            <div key={i.t} className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
              <i.icon className="size-5 text-primary" />
              <h3 className="mt-4 text-base font-semibold">{i.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{i.d}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Brands we support */}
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

      {/* Customer reviews */}
      <Section>
        <SectionHeading
          eyebrow="Reviews"
          title="Customer reviews"
          description="We only publish reviews from real, verified customers."
        />
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-dashed border-border bg-surface p-6 text-sm text-muted-foreground"
            >
              <p className="font-semibold text-foreground">Review slot {i}</p>
              <p className="mt-2 leading-relaxed">
                Reserved for a verified customer review. Nothing is published here until a real
                review has been collected and approved.
              </p>
            </div>
          ))}
        </div>
        <div className="mt-6">
          <PlaceholderNote>
            No ratings, review counts or testimonials have been invented. Collected reviews will
            replace these slots.
          </PlaceholderNote>
        </div>
      </Section>

      {/* Latest blog posts */}
      <Section muted>
        <SectionHeading
          eyebrow="Journal"
          title="Latest from the blog"
          description="Practical guides on caring for your device."
          action={
            <Link to="/blog" className="text-sm font-semibold text-primary hover:underline">
              All articles
            </Link>
          }
        />
        <div className="grid gap-4 sm:grid-cols-3">
          {BLOG_POSTS.map((p) => (
            <Link
              key={p.slug}
              to="/blog"
              className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-lift)]"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                {p.category}
              </span>
              <h3 className="mt-3 text-base font-semibold leading-snug">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.excerpt}</p>
              <p className="mt-4 text-xs text-muted-foreground">{p.date}</p>
            </Link>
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
