import { createFileRoute, Link } from "@tanstack/react-router";
import workshopImg from "@/assets/workshop.jpg";
import heroImg from "@/assets/hero.jpg";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — iAURA Mobile | Sunyani's Mobile Tech Studio" },
      {
        name: "description",
        content:
          "iAURA Mobile is a premium mobile technology studio in Sunyani, Ghana — built on precision, honesty, and a deep respect for the devices that power daily life.",
      },
      { property: "og:title", content: "About — iAURA Mobile" },
      {
        property: "og:description",
        content:
          "A premium mobile technology studio in Sunyani, Ghana — built on precision, honesty, and respect for your devices.",
      },
    ],
  }),
  component: AboutPage,
});

const values = [
  {
    no: "01",
    title: "Precision over speed",
    desc: "We'd rather take the time to do it right. Every repair is done under magnification with calibrated tools and genuine-grade parts.",
  },
  {
    no: "02",
    title: "Honesty first",
    desc: "Free diagnostics, upfront quotes, and no pressure. If your device doesn't need a repair, we'll tell you.",
  },
  {
    no: "03",
    title: "Local pride",
    desc: "Born in Sunyani, built for the Bono Region. World-class tech care, delivered at home — not imported as an afterthought.",
  },
];

const timeline = [
  { year: "2023", event: "iAURA Mobile opens its doors in Sunyani Central." },
  { year: "2024", event: "2,400+ devices restored, 4.9★ customer rating." },
  { year: "2025", event: "Introduced data-first water damage recovery protocol." },
  { year: "2026", event: "Expanding accessory range with iAURA-certified audio gear." },
];

function AboutPage() {
  return (
    <div>
      {/* Header */}
      <section className="border-b border-border/60 hero-glow">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
            About iAURA
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-[1.05] tracking-tight text-balance sm:text-5xl">
            A tech studio built on
            <span className="font-serif font-normal italic text-primary"> craft, not shortcuts.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
            iAURA Mobile is Sunyani's premier mobile technology studio. We restore phones and
            devices with the precision of a workshop and the warmth of a local business that
            knows your name.
          </p>
        </div>
      </section>

      {/* Story + image */}
      <section className="border-b border-border/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-2 lg:items-center">
          <div className="relative">
            <div className="absolute -inset-3 rounded-[1.75rem] bg-primary/10 blur-2xl" />
            <img
              src={workshopImg}
              alt="An iAURA technician at work in the Sunyani studio"
              width={1024}
              height={1024}
              loading="lazy"
              className="relative aspect-square w-full rounded-[1.5rem] border border-border object-cover"
            />
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
              Our story
            </p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Restoring tech, restoring trust.
            </h2>
            <div className="mt-5 space-y-4 text-base leading-relaxed text-muted-foreground">
              <p>
                iAURA Mobile started with a simple frustration: phone repairs in Sunyani too often
                meant market-grade parts, vague pricing, and no warranty. We believed a city this
                vibrant deserved better — a studio where precision work and honest service aren't
                luxuries, they're the baseline.
              </p>
              <p>
                Today we've restored thousands of devices, from cracked screens to dead
                motherboards. Every repair leaves our bench with a 12-month warranty, because we
                stand behind the work we do.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="border-b border-border/60 bg-surface/40">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="border-b border-border pb-5">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              What we stand for
            </h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {values.map((v) => (
              <div key={v.no} className="rounded-2xl border border-border bg-card p-6">
                <span className="font-mono text-sm text-primary">{v.no}</span>
                <h3 className="mt-4 font-display text-xl font-semibold">{v.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="border-b border-border/60">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="border-b border-border pb-5">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              The journey
            </h2>
          </div>
          <div className="mt-8 space-y-px">
            {timeline.map((t) => (
              <div
                key={t.year}
                className="flex items-center gap-6 border-b border-border/60 px-2 py-5"
              >
                <span className="w-16 shrink-0 font-mono text-sm font-medium text-primary">
                  {t.year}
                </span>
                <p className="text-sm text-foreground sm:text-base">{t.event}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Image band */}
      <section className="border-b border-border/60">
        <div className="relative overflow-hidden">
          <img
            src={heroImg}
            alt="A restored smartphone screen glowing in warm light"
            width={1024}
            height={1280}
            loading="lazy"
            className="h-64 w-full object-cover sm:h-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0">
            <div className="mx-auto max-w-6xl px-5 pb-8 sm:px-8">
              <p className="font-serif text-2xl italic text-cream sm:text-3xl">
                "Your tech, restored — that's not a slogan. That's the standard."
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section>
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="flex flex-col items-center gap-5 text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Come see the studio.
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              We're in Sunyani Central, open six days a week. Walk in, or message us first.
            </p>
            <Link
              to="/contact"
              className="inline-flex items-center rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02] active:scale-95"
            >
              Get directions
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
