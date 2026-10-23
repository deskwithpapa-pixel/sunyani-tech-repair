import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Gamepad2,
  Glasses,
  Globe2,
  Headphones,
  Laptop,
  LockKeyhole,
  MessageCircle,
  PackageCheck,
  Plane,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Truck,
} from "lucide-react";

import { Container, Section, SectionHeading } from "@/components/site/Section";
import { BUSINESS, formatGHS, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pre-orders")({
  head: () => ({
    meta: [
      { title: "Global Pre-Orders | Rare Tech Imports to Ghana | iAURA Mobile" },
      {
        name: "description",
        content:
          "Ghana's Premier E-Commerce Platform for Rare Tech Imports. Pre-order hard-to-find tech from global warehouses with fast doorstep delivery across all 16 regions of Ghana. Clear landed prices, verified authenticity and 10-21 day delivery windows.",
      },
      { property: "og:title", content: "Global Pre-Orders | iAURA Mobile" },
      {
        property: "og:description",
        content:
          "Ghana's Premier E-Commerce Platform for Rare Tech Imports, Smart Innovations, and Fast Doorstep Delivery Across All 16 Regions — Ghana exclusive access to rare imports — spatial computers, foldables, gaming handhelds and creator gear.",
      },
    ],
  }),
  component: PreOrdersPage,
});

type PreOrderItem = {
  id: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  price: number;
  eta: string;
  specs: string[];
  icon: typeof Glasses;
  gradient: string;
};

const PRE_ORDER_ITEMS: PreOrderItem[] = [
  {
    id: "vision-pro",
    name: "Apple Vision Pro",
    category: "Spatial computing",
    tagline: "The headset you won't find on a Ghanaian shelf.",
    description:
      "A complete spatial computer with immersive apps, cinema-grade video and eye-and-hand control. Sourced new and sealed with the correct regional power accessories.",
    price: 29900,
    eta: "10-14 days",
    specs: ["256GB", "New & sealed", "US/EU plug kit"],
    icon: Glasses,
    gradient: "from-slate-950 via-slate-800 to-indigo-800",
  },
  {
    id: "galaxy-z-fold6-se",
    name: "Samsung Galaxy Z Fold6 Special Edition",
    category: "Limited foldable",
    tagline: "The slim Fold that never officially launched here.",
    description:
      "A limited-run foldable with a larger display, upgraded cameras and a thinner chassis. We source the exact colour and storage you want through verified global partners.",
    price: 21500,
    eta: "10-14 days",
    specs: ["512GB", "Unlocked", "Special Edition"],
    icon: Smartphone,
    gradient: "from-indigo-950 via-violet-800 to-fuchsia-700",
  },
  {
    id: "rog-ally-x",
    name: "ASUS ROG Ally X",
    category: "Handheld gaming",
    tagline: "Desktop-class gaming that fits in your bag.",
    description:
      "The upgraded ROG handheld with double the battery, 24GB RAM and a 1TB SSD. Ideal for AAA titles, emulation and Windows gaming on the move.",
    price: 13800,
    eta: "12-16 days",
    specs: ["1TB SSD", "24GB RAM", "Windows 11"],
    icon: Gamepad2,
    gradient: "from-zinc-950 via-purple-900 to-rose-700",
  },
  {
    id: "osmo-pocket-3",
    name: "DJI Osmo Pocket 3 Creator Combo",
    category: "Creator gear",
    tagline: "Cinematic stabilisation for Ghana's creators.",
    description:
      "A 1-inch sensor gimbal camera with a rotating touchscreen, wireless mic and all-day battery. The Creator Combo adds the essentials for interviews and travel films.",
    price: 8900,
    eta: "7-10 days",
    specs: ["1-inch sensor", "Creator Combo", "4K/120fps"],
    icon: Camera,
    gradient: "from-slate-950 via-cyan-900 to-teal-700",
  },
  {
    id: "sony-wh-1000xm6",
    name: "Sony WH-1000XM6",
    category: "Flagship audio",
    tagline: "Reference-grade noise cancelling, imported.",
    description:
      "Sony's newest flagship headphones with adaptive noise cancelling, studio-quality calls and a folding design. Authenticity verified before it leaves the warehouse.",
    price: 4500,
    eta: "10-14 days",
    specs: ["Flagship ANC", "30-hour battery", "New & sealed"],
    icon: Headphones,
    gradient: "from-neutral-950 via-zinc-800 to-amber-700",
  },
  {
    id: "framework-laptop-13",
    name: "Framework Laptop 13",
    category: "Repairable laptop",
    tagline: "A laptop built to be upgraded, not replaced.",
    description:
      "A modular 13-inch laptop with user-swappable ports, battery and mainboard. Configured with the latest AMD Ryzen AI platform and shipped with a UK/EU power adapter.",
    price: 17900,
    eta: "14-21 days",
    specs: ["Ryzen AI 7", "16GB RAM", "1TB SSD"],
    icon: Laptop,
    gradient: "from-slate-950 via-blue-900 to-indigo-700",
  },
];

const PROCESS_STEPS = [
  {
    title: "Choose your import",
    description:
      "Pick a rare item and send us your preferred colour, storage or configuration on WhatsApp.",
    icon: Sparkles,
  },
  {
    title: "Confirm the landed price",
    description:
      "We check live global availability and confirm the final price, delivery window and 30% deposit.",
    icon: BadgeCheck,
  },
  {
    title: "We source and ship",
    description:
      "Your item is purchased from a verified partner, inspected and dispatched from the global warehouse.",
    icon: Plane,
  },
  {
    title: "Collect in Sunyani",
    description:
      "Track updates from dispatch to arrival, then collect in store or arrange local delivery.",
    icon: PackageCheck,
  },
];

function depositFor(price: number) {
  return Math.round((price * 0.3) / 50) * 50;
}

function preOrderLink(item: PreOrderItem) {
  return whatsappLink(
    `Hello iAURA Mobile, I'd like to pre-order the ${item.name} (${formatGHS(item.price)}). Please confirm availability, the deposit and the delivery timeline.`,
  );
}

function PreOrderCard({ item }: { item: PreOrderItem }) {
  const Icon = item.icon;
  const deposit = depositFor(item.price);

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)] transition-shadow duration-200 hover:shadow-[var(--shadow-lift)]">
      <div className={cn("relative overflow-hidden bg-gradient-to-br p-6 text-white", item.gradient)}>
        <div
          className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-white/10 blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-16 -left-10 size-36 rounded-full bg-amber-300/20 blur-2xl"
          aria-hidden="true"
        />
        <div className="relative flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm">
            <Globe2 className="size-3" aria-hidden="true" />
            {item.category}
          </span>
          <span className="grid size-11 place-items-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm">
            <Icon className="size-5" aria-hidden="true" />
          </span>
        </div>
        <h3 className="relative mt-5 font-display text-xl font-extrabold leading-tight text-balance">
          {item.name}
        </h3>
        <p className="relative mt-2 text-sm leading-relaxed text-white/70">{item.tagline}</p>
        <span className="relative mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-950">
          <Sparkles className="size-3" aria-hidden="true" />
          Ghana exclusive
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-6">
        <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p>

        <ul className="flex flex-wrap gap-1.5" aria-label={`${item.name} specifications`}>
          {item.specs.map((spec) => (
            <li
              key={spec}
              className="rounded-full bg-surface px-2.5 py-1 text-[11px] font-semibold text-foreground"
            >
              {spec}
            </li>
          ))}
        </ul>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Estimated landed price
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold">{formatGHS(item.price)}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            Includes global shipping, duties and delivery to Sunyani.
          </p>
        </div>

        <div className="flex items-start gap-2.5 text-sm">
          <Clock3 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            <span className="font-semibold">Ships from global warehouse in {item.eta}</span>
            <span className="block text-xs text-muted-foreground">
              Delivery updates shared on WhatsApp
            </span>
          </p>
        </div>

        <div className="flex items-start gap-2.5 text-sm">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-green" aria-hidden="true" />
          <p>
            <span className="font-semibold">Authenticity checked</span>
            <span className="block text-xs text-muted-foreground">
              Inspected before international dispatch
            </span>
          </p>
        </div>

        <div className="mt-auto pt-2">
          <a
            href={preOrderLink(item)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.01] active:scale-[0.99]"
          >
            <LockKeyhole className="size-4" aria-hidden="true" />
            Secure Pre-Order
          </a>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
            Reserve with a {formatGHS(deposit)} deposit after availability is confirmed. No online
            payment is taken on this page.
          </p>
        </div>
      </div>
    </article>
  );
}

function PreOrdersPage() {
  return (
    <>
      <div className="relative overflow-hidden bg-gradient-to-br from-indigo-950 via-purple-900 to-fuchsia-800 text-white">
        <div
          className="pointer-events-none absolute -left-24 top-0 size-72 rounded-full bg-amber-300/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 right-0 size-96 rounded-full bg-fuchsia-500/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.15]"
          aria-hidden="true"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />

        <Container className="relative py-12 sm:py-16 lg:py-20">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-white/65">
            <Link to="/" className="hover:text-white">Home</Link>
            <ChevronRight className="size-3" aria-hidden="true" />
            <span className="text-white">Global Pre-Orders</span>
          </nav>

          <span className="mt-6 inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-300/15 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
            <Globe2 className="size-3.5" aria-hidden="true" />
            Ghana Exclusive
          </span>

          <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[1.05] text-balance sm:text-5xl lg:text-6xl">
            Global Pre-Orders
            <span className="mt-2 block text-amber-300">Rare tech, delivered to Ghana.</span>
          </h1>

          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
            Hard-to-find devices that rarely reach local shelves — sourced from verified global
            warehouses, inspected before dispatch and delivered to Sunyani with a clear landed
            price.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#rare-imports"
              className="inline-flex items-center gap-2 rounded-full bg-amber-300 px-6 py-3 text-sm font-bold text-indigo-950 transition-transform hover:scale-[1.02]"
            >
              Browse rare imports
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
            <a
              href={whatsappLink(
                "Hello iAURA Mobile, I have a question about a global pre-order.",
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              Talk to a sourcing specialist
            </a>
          </div>

          <dl className="mt-10 grid max-w-3xl gap-3 sm:grid-cols-3">
            {[
              { icon: Clock3, label: "Delivery window", value: "7-21 days" },
              { icon: ShieldCheck, label: "Authenticity", value: "Verified imports" },
              { icon: LockKeyhole, label: "To reserve", value: "30% deposit" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm"
              >
                <dt className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-white/60">
                  <stat.icon className="size-3.5" aria-hidden="true" />
                  {stat.label}
                </dt>
                <dd className="mt-1 font-display text-lg font-bold">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </div>

      <Section id="rare-imports">
        <SectionHeading
          eyebrow="Curated imports"
          title="Rare tech worth the wait"
          description="A rotating selection of exclusive devices we can source for Ghana. Prices are estimated landed prices and are confirmed before any deposit is taken."
          action={
            <a
              href={whatsappLink(
                "Hello iAURA Mobile, I'm looking for a rare device that isn't listed on your pre-order page.",
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 self-start rounded-xl border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-surface"
            >
              Request a device
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          }
        />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PRE_ORDER_ITEMS.map((item) => (
            <PreOrderCard key={item.id} item={item} />
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface p-5">
          <p className="text-xs leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground">How pricing works:</span> each price is
            an estimate that already includes shipping, customs duties and delivery to Sunyani.
            Global prices can move before purchase, so we confirm the final landed price and
            deposit with you on WhatsApp before sourcing begins. Deposit is refundable if we cannot
            fulfil the order.
          </p>
        </div>
      </Section>

      <Section muted>
        <SectionHeading
          align="center"
          eyebrow="Simple process"
          title="From global warehouse to your hands"
          description="No guesswork and no hidden fees. You approve every cost before we place the order."
        />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS_STEPS.map((step, index) => (
            <li
              key={step.title}
              className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <step.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-xs font-bold text-muted-foreground">
                  0{index + 1}
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Section>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-purple-900 to-fuchsia-800 px-6 py-10 text-white sm:px-10 sm:py-14">
          <div
            className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-amber-300/20 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-amber-300/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Can't find it locally?
              </span>
              <h2 className="mt-4 font-display text-2xl font-extrabold text-balance sm:text-3xl">
                Tell us the device. We'll source it.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/70">
                Flagship phones, creator tools, repair parts or limited editions — send us the model
                and we'll check global availability, landed cost and delivery time.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
              <a
                href={whatsappLink(
                  "Hello iAURA Mobile, I'd like help sourcing a rare device through Global Pre-Orders.",
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-300 px-5 py-3 text-sm font-bold text-indigo-950 transition-transform hover:scale-[1.01]"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                Start a pre-order
              </a>
              <a
                href={`tel:${BUSINESS.phoneTel}`}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                Call {BUSINESS.phoneDisplay}
              </a>
            </div>
          </div>
          <p className="relative mt-6 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-white/60">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              No online payment
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="size-3.5" aria-hidden="true" />
              Delivery to Sunyani
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Globe2 className="size-3.5" aria-hidden="true" />
              Verified global partners
            </span>
          </p>
        </div>
      </Section>
    </>
  );
}
