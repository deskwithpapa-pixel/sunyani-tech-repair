import { createFileRoute, Link } from "@tanstack/react-router";
import heroImg from "@/assets/hero.jpg";
import beforeImg from "@/assets/before.jpg";
import afterImg from "@/assets/after.jpg";
import workshopImg from "@/assets/workshop.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "iAURA Mobile — Your Tech. Restored. | Phone Repairs in Sunyani, Ghana" },
      {
        name: "description",
        content:
          "Sunyani's premier mobile technology studio — expert phone repairs, premium accessories, and precision diagnostics. Your tech, restored.",
      },
      { property: "og:title", content: "iAURA Mobile — Your Tech. Restored." },
      {
        property: "og:description",
        content:
          "Sunyani's premier mobile technology studio. Expert phone repairs, premium accessories, and precision diagnostics.",
      },
      { property: "og:image", content: "/images/hero-og.jpg" },
      { name: "twitter:image", content: "/images/hero-og.jpg" },
    ],
  }),
  component: Index,
});

const services = [
  {
    no: "01",
    title: "Screen Restoration",
    desc: "OLED & LCD display replacement using genuine-grade glass that preserves TrueTone and color accuracy.",
    from: "From ₵450",
  },
  {
    no: "02",
    title: "Power & Battery",
    desc: "High-cycle battery refreshes and charging port overhauls that bring dead devices back to life.",
    from: "From ₵280",
  },
  {
    no: "03",
    title: "Logic Repair",
    desc: "Precision micro-soldering for motherboard failures, water damage, and reliable data recovery.",
    from: "From ₵120",
  },
  {
    no: "04",
    title: "Accessories",
    desc: "Curated cases, tempered glass, cables, and chargers — iAURA-certified quality, not market knockoffs.",
    from: "From ₵40",
  },
];

const pricing = [
  { service: "Diagnostic assessment", price: "₵50", note: "Refunded on repair" },
  { service: "Display replacement", price: "From ₵450", note: "Genuine-grade" },
  { service: "Battery refresh", price: "From ₵280", note: "12-month warranty" },
  { service: "Charging port repair", price: "From ₵180", note: "Same-day" },
  { service: "Water damage recovery", price: "From ₵220", note: "Data-first" },
  { service: "Accessory fitting", price: "Free", note: "With purchase" },
];

const stats = [
  { value: "2,400+", label: "Devices restored" },
  { value: "60 min", label: "Express repair" },
  { value: "12 mo", label: "Warranty" },
  { value: "4.9★", label: "Customer rating" },
];

function Index() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden hero-glow">
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-14 sm:px-8 sm:pt-20">
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
                <span className="size-1.5 rounded-full bg-primary" />
                Now open in Sunyani
              </span>
              <h1 className="mt-6 font-display text-5xl font-bold leading-[0.95] tracking-tight text-balance sm:text-6xl lg:text-7xl">
                Your Tech.
                <br />
                <span className="font-serif font-normal italic text-primary">Restored.</span>
              </h1>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">
                Ghana's premier destination for expert mobile repairs and curated accessories.
                Precision work, honest diagnostics, devices brought back to life.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link
                  to="/contact"
                  className="inline-flex items-center rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02] active:scale-95"
                >
                  Book a repair
                </Link>
                <Link
                  to="/services"
                  className="inline-flex items-center rounded-full border border-border px-7 py-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                >
                  View services
                </Link>
              </div>

              <div className="mt-12 grid grid-cols-2 gap-6 sm:grid-cols-4">
                {stats.map((s) => (
                  <div key={s.label}>
                    <p className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                      {s.value}
                    </p>
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                      {s.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-4 rounded-[2rem] bg-primary/10 blur-2xl" />
              <img
                src={heroImg}
                alt="A pristine smartphone screen restored to perfect clarity by iAURA Mobile"
                width={1024}
                height={1280}
                className="relative aspect-[4/5] w-full rounded-[1.75rem] border border-border object-cover shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Services preview */}
      <section className="border-t border-border/60 bg-surface/40">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <div className="flex items-end justify-between border-b border-border pb-5">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              What we do
            </h2>
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              01 — 04
            </span>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {services.map((s) => (
              <div
                key={s.no}
                className="group rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/40"
              >
                <div className="flex items-start justify-between">
                  <span className="font-mono text-sm text-primary">{s.no}</span>
                  <span className="font-mono text-xs text-muted-foreground">{s.from}</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary transition-opacity hover:opacity-80"
            >
              Explore all services →
            </Link>
          </div>
        </div>
      </section>

      {/* Restoration before / after */}
      <section className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
              The restoration
            </p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              From shattered to pristine.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Every device that comes through our doors leaves better than it arrived. Here's what
              restoration looks like in practice.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <figure className="overflow-hidden rounded-2xl border border-border">
              <img
                src={beforeImg}
                alt="A severely cracked smartphone screen before repair"
                width={800}
                height={1000}
                loading="lazy"
                className="aspect-[4/5] w-full object-cover"
              />
              <figcaption className="flex items-center justify-between bg-card px-4 py-3">
                <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  Before
                </span>
                <span className="font-mono text-[10px] text-destructive">Stage 01</span>
              </figcaption>
            </figure>
            <figure className="overflow-hidden rounded-2xl border border-primary/30">
              <img
                src={afterImg}
                alt="The same smartphone screen perfectly restored by iAURA Mobile"
                width={800}
                height={1000}
                loading="lazy"
                className="aspect-[4/5] w-full object-cover"
              />
              <figcaption className="flex items-center justify-between bg-card px-4 py-3">
                <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  After
                </span>
                <span className="font-mono text-[10px] text-primary">Stage 02</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Process strip with workshop image */}
      <section className="border-t border-border/60 bg-surface/40">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:items-center">
          <div className="relative order-2 lg:order-1">
            <div className="absolute -inset-3 rounded-[1.75rem] bg-primary/10 blur-2xl" />
            <img
              src={workshopImg}
              alt="An iAURA technician performing precision micro-soldering on a phone motherboard"
              width={1024}
              height={1024}
              loading="lazy"
              className="relative aspect-square w-full rounded-[1.5rem] border border-border object-cover"
            />
          </div>
          <div className="order-1 lg:order-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
              The craft
            </p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Precision, not guesswork.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Our technicians work under magnification with calibrated tools and genuine-grade
              components. We diagnose before we touch, quote before we cut, and warrant every
              repair we complete.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                "Free diagnostic before any work begins",
                "Genuine-grade parts, never market knockoffs",
                "12-month warranty on every repair",
                "Data-first approach for water-damaged devices",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-foreground">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <div className="text-center">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
              Transparent pricing
            </p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Honest rates, no hidden fees.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
              Quality work at fair local rates. Diagnostic fees are refunded when you proceed with
              the repair.
            </p>
          </div>

          <div className="mx-auto mt-10 max-w-2xl divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {pricing.map((p) => (
              <div
                key={p.service}
                className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{p.service}</p>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    {p.note}
                  </p>
                </div>
                <span className="font-mono text-sm font-medium text-primary">{p.price}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-14 text-center sm:px-12">
            <div className="absolute -bottom-16 -right-16 size-56 rounded-full bg-white/10 blur-3xl" />
            <div className="relative">
              <h2 className="font-display text-3xl font-bold tracking-tight text-primary-foreground sm:text-4xl">
                Ready to restore your tech?
              </h2>
              <p className="mx-auto mt-3 max-w-md text-primary-foreground/80">
                Walk in or message us on WhatsApp. Most express repairs are done in under an hour.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link
                  to="/contact"
                  className="inline-flex items-center rounded-full bg-primary-foreground px-7 py-3.5 text-sm font-semibold text-primary transition-transform hover:scale-[1.02] active:scale-95"
                >
                  Book a repair
                </Link>
                <a
                  href="https://wa.me/233200000000"
                  className="inline-flex items-center rounded-full border border-primary-foreground/40 px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/10"
                >
                  WhatsApp us
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
