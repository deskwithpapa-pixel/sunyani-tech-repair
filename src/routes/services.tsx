import { createFileRoute, Link } from "@tanstack/react-router";
import workshopImg from "@/assets/workshop.jpg";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Services — iAURA Mobile | Phone Repairs & Accessories in Sunyani" },
      {
        name: "description",
        content:
          "Phone repairs, premium accessories, and precision diagnostics at iAURA Mobile in Sunyani — screen restoration, battery refresh, logic repair, data recovery, and more.",
      },
      { property: "og:title", content: "Services — iAURA Mobile" },
      {
        property: "og:description",
        content:
          "Phone repairs, premium accessories, and precision diagnostics at iAURA Mobile in Sunyani.",
      },
    ],
  }),
  component: ServicesPage,
});

const repairServices = [
  {
    no: "01",
    title: "Screen Restoration",
    desc: "OLED and LCD display replacement using genuine-grade glass. We preserve TrueTone, color accuracy, and touch sensitivity — no washed-out market replacements.",
    bullets: ["Genuine-grade OLED/LCD", "TrueTone preserved", "Same-day on most models"],
    from: "From ₵450",
  },
  {
    no: "02",
    title: "Battery & Power",
    desc: "High-cycle battery refreshes and charging port overhauls. If your phone dies by noon or won't charge reliably, we bring its power system back to spec.",
    bullets: ["OEM-spec cells", "Charging port rebuild", "Battery health report"],
    from: "From ₵280",
  },
  {
    no: "03",
    title: "Logic & Micro-soldering",
    desc: "Precision board-level repair for motherboard failures, short circuits, and component damage. Work done under magnification with calibrated tools.",
    bullets: ["Board-level diagnostics", "Micro-soldering", "Component replacement"],
    from: "From ₵120",
  },
  {
    no: "04",
    title: "Water Damage Recovery",
    desc: "Data-first recovery for liquid-damaged devices. We stabilize the board, recover what we can, and only proceed to repair once your data is safe.",
    bullets: ["Data-first approach", "Board stabilization", "Corrosion treatment"],
    from: "From ₵220",
  },
];

const accessoryServices = [
  {
    no: "05",
    title: "Premium Accessories",
    desc: "Curated cases, tempered glass, braided cables, fast chargers, and audio gear — iAURA-certified quality you won't find at the market.",
    bullets: ["Tempered glass fitting", "Fast-charging kits", "Audio & wearables"],
    from: "From ₵40",
  },
  {
    no: "06",
    title: "Software & Optimization",
    desc: "OS issues, performance tuning, storage recovery, and clean reinstalls. We get sluggish or glitchy phones running like new without losing your data.",
    bullets: ["Performance tuning", "OS repair & reinstall", "Storage recovery"],
    from: "From ₵80",
  },
  {
    no: "07",
    title: "Diagnostics",
    desc: "Free, no-obligation diagnostic on any device. We tell you exactly what's wrong and what it costs before any work begins — refunded when you repair.",
    bullets: ["Free assessment", "Honest quote first", "No hidden fees"],
    from: "Free",
  },
];

const steps = [
  { no: "01", title: "Diagnose", desc: "Free assessment — we find the real problem." },
  { no: "02", title: "Quote", desc: "Honest upfront price, no surprises." },
  { no: "03", title: "Repair", desc: "Precision work with genuine-grade parts." },
  { no: "04", title: "Warranty", desc: "12-month warranty on every repair." },
];

function ServiceCard({
  s,
}: {
  s: (typeof repairServices)[number];
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/40 sm:p-7">
      <div className="flex items-start justify-between">
        <span className="font-mono text-sm text-primary">{s.no}</span>
        <span className="font-mono text-xs text-muted-foreground">{s.from}</span>
      </div>
      <h3 className="mt-4 font-display text-xl font-semibold">{s.title}</h3>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
      <ul className="mt-5 space-y-2">
        {s.bullets.map((b) => (
          <li key={b} className="flex items-center gap-2.5 text-sm text-foreground">
            <span className="size-1.5 shrink-0 rounded-full bg-primary" />
            {b}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ServicesPage() {
  return (
    <div>
      {/* Header */}
      <section className="border-b border-border/60 hero-glow">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
            Services
          </p>
          <h1 className="mt-4 max-w-2xl font-display text-4xl font-bold leading-[1.05] tracking-tight text-balance sm:text-5xl">
            Everything your device needs,
            <span className="font-serif font-normal italic text-primary"> under one roof.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
            From cracked screens to dead motherboards, we restore mobile tech with precision parts
            and honest pricing. Walk in, or message us first.
          </p>
        </div>
      </section>

      {/* Repair services */}
      <section className="border-b border-border/60">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="flex items-end justify-between border-b border-border pb-5">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Repairs
            </h2>
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              01 — 04
            </span>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {repairServices.map((s) => (
              <ServiceCard key={s.no} s={s} />
            ))}
          </div>
        </div>
      </section>

      {/* Accessories & software */}
      <section className="border-b border-border/60 bg-surface/40">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="flex items-end justify-between border-b border-border pb-5">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Accessories & software
            </h2>
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              05 — 07
            </span>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {accessoryServices.map((s) => (
              <ServiceCard key={s.no} s={s} />
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="border-b border-border/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-2 lg:items-center">
          <div className="relative">
            <div className="absolute -inset-3 rounded-[1.75rem] bg-primary/10 blur-2xl" />
            <img
              src={workshopImg}
              alt="An iAURA technician performing precision micro-soldering"
              width={1024}
              height={1024}
              loading="lazy"
              className="relative aspect-square w-full rounded-[1.5rem] border border-border object-cover"
            />
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
              How it works
            </p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Four steps. Zero surprises.
            </h2>
            <div className="mt-8 space-y-5">
              {steps.map((step) => (
                <div key={step.no} className="flex gap-5">
                  <span className="font-mono text-sm text-primary">{step.no}</span>
                  <div className="border-l border-border pl-5">
                    <h3 className="font-display text-lg font-semibold">{step.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section>
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="flex flex-col items-center gap-5 text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Not sure what your device needs?
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Bring it in for a free diagnostic. We'll tell you exactly what's wrong and what it
              costs — no pressure.
            </p>
            <Link
              to="/contact"
              className="inline-flex items-center rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02] active:scale-95"
            >
              Book a repair
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
