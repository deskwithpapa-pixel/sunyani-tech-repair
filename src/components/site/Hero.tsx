import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Repeat,
  Truck,
  Wrench,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Homepage hero: a 4-slide brand carousel. Everything is CSS and text (no images, no 3D
 * library), so it loads fast on slow connections. Visual scenes are hidden on phones so
 * products stay close to the top of the page.
 *
 * Accessibility: autoplay pauses on hover, on keyboard focus and via a visible pause button,
 * and is switched off for visitors who prefer reduced motion. Inactive slides are hidden from
 * keyboard and screen readers.
 */

const AUTOPLAY_MS = 6500;

const BTN_PRIMARY =
  "inline-flex items-center gap-2 rounded-xl bg-brand-green px-6 py-3.5 text-sm font-bold text-brand-green-foreground transition-[filter] hover:brightness-110 sm:text-base";
const BTN_SECONDARY =
  "inline-flex items-center rounded-xl border border-white/40 px-6 py-3.5 text-sm font-semibold transition-colors hover:bg-white/10 sm:text-base";

const BG_BRAND =
  "radial-gradient(70% 90% at 85% 20%, color-mix(in oklab, var(--brand-green) 22%, transparent), transparent 70%), radial-gradient(80% 100% at 0% 100%, color-mix(in oklab, var(--brand-purple) 70%, transparent), transparent 70%)";
const BG_REPAIR =
  "radial-gradient(70% 90% at 12% 15%, color-mix(in oklab, var(--brand-purple) 80%, transparent), transparent 70%), radial-gradient(60% 80% at 95% 90%, color-mix(in oklab, var(--brand-green) 20%, transparent), transparent 70%)";
const BG_TRADE =
  "radial-gradient(70% 90% at 80% 10%, color-mix(in oklab, var(--brand-purple) 75%, transparent), transparent 70%), radial-gradient(70% 90% at 5% 95%, color-mix(in oklab, var(--brand-green) 24%, transparent), transparent 70%)";
const BG_DELIVERY =
  "radial-gradient(70% 90% at 10% 85%, color-mix(in oklab, var(--brand-green) 24%, transparent), transparent 70%), radial-gradient(80% 100% at 100% 0%, color-mix(in oklab, var(--brand-purple) 72%, transparent), transparent 70%)";

type SlideProps = {
  index: number;
  active: boolean;
  total: number;
  background: string;
  children: ReactNode;
};

function Slide({ index, active, total, background, children }: SlideProps) {
  return (
    <div
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${total}`}
      className={`relative col-start-1 row-start-1 overflow-hidden transition-[opacity,visibility] duration-500 ${
        active ? "visible opacity-100" : "invisible opacity-0"
      }`}
    >
      <div aria-hidden="true" className="absolute inset-0" style={{ background }} />
      <div className="relative">{children}</div>
    </div>
  );
}

/** Left text column + optional right visual, shared by slides 2 to 4. */
function TextSlide({
  eyebrow,
  title,
  accent,
  text,
  actions,
  visual,
}: {
  eyebrow: string;
  title: string;
  accent: string;
  text: string;
  actions: ReactNode;
  visual: ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-7xl flex-col items-center gap-10 px-5 py-9 sm:px-8 md:flex-row md:py-16">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-green">
          {eyebrow}
        </p>
        <h2 className="mt-3 font-display text-[2.4rem] font-extrabold leading-[1.04] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
          {title}
          <br />
          <span className="text-brand-green">{accent}</span>
        </h2>
        <p className="mt-4 max-w-md text-[0.95rem] text-white/80 sm:text-lg">{text}</p>
        <div className="mt-6 flex flex-wrap gap-3">{actions}</div>
      </div>
      <div aria-hidden="true" className="hero-scene hidden min-w-0 flex-1 justify-center md:flex">
        <div className="hero-stage relative h-[400px] w-[420px] max-w-full">{visual}</div>
      </div>
    </div>
  );
}

function RepairVisual() {
  return (
    <>
      <div className="hero-float-a absolute left-24 top-6 h-[360px] w-[200px] rounded-[36px] border-2 border-white/15 bg-gradient-to-br from-zinc-800 to-slate-950 shadow-2xl">
        <span className="absolute inset-3 rounded-[26px] bg-gradient-to-b from-slate-800 to-slate-950" />
        <svg
          viewBox="0 0 200 360"
          className="absolute inset-0 size-full"
          fill="none"
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M120 30 L96 118 L132 160 L84 250 L112 330" />
          <path d="M96 118 L48 140 L40 196" />
          <path d="M132 160 L168 150 L176 214" />
          <path d="M84 250 L44 262" />
        </svg>
      </div>
      <div className="hero-float-b absolute bottom-10 left-64 grid size-24 place-items-center rounded-3xl bg-brand-green text-brand-green-foreground shadow-2xl">
        <Wrench className="size-11" />
      </div>
    </>
  );
}

function TradeVisual() {
  return (
    <>
      <div className="hero-float-b absolute left-6 top-24 h-[250px] w-[140px] -rotate-6 rounded-[28px] border-2 border-white/15 bg-gradient-to-br from-zinc-800 to-slate-950 shadow-2xl">
        <span className="absolute inset-2.5 rounded-[20px] bg-gradient-to-b from-slate-700 to-slate-950" />
      </div>
      <div className="hero-float-a absolute left-60 top-10 h-[250px] w-[140px] rotate-6 rounded-[28px] border-2 border-white/15 bg-gradient-to-br from-zinc-800 to-slate-950 shadow-2xl">
        <span className="absolute inset-2.5 rounded-[20px] bg-gradient-to-b from-fuchsia-600/80 via-brand-purple to-slate-950" />
      </div>
      <div className="hero-float-c absolute left-36 top-48 grid size-24 place-items-center rounded-full bg-brand-green text-brand-green-foreground shadow-2xl">
        <Repeat className="size-11" />
      </div>
    </>
  );
}

function DeliveryVisual() {
  return (
    <>
      <div className="hero-float-a absolute left-20 top-20 grid size-48 place-items-center rounded-[44px] bg-gradient-to-br from-white to-purple-200 shadow-2xl">
        <Truck className="size-24 text-brand-purple" />
      </div>
      <div className="hero-float-b absolute left-4 top-44 rounded-full bg-brand-green px-5 py-2.5 text-sm font-bold text-brand-green-foreground shadow-xl">
        Sunyani
      </div>
      <div className="hero-float-c absolute left-60 top-14 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-slate-950 shadow-xl">
        Accra
      </div>
    </>
  );
}

/**
 * Live clock for the floating watch. Shows the visitor's own device time (their time zone and
 * 12/24-hour style) and keeps ticking. Nothing is rendered from the server clock, so there is
 * no mismatch on first load: a placeholder shows until the browser takes over.
 */
function LiveClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") setNow(new Date());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (!now) return <span className="tabular-nums leading-none">--:--</span>;

  const parts = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).formatToParts(now);
  const hour = parts.find((part) => part.type === "hour")?.value ?? "";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "";
  const period = parts.find((part) => part.type === "dayPeriod")?.value;

  return (
    <span className="flex flex-col items-center leading-none tabular-nums">
      <span>
        {hour}
        <span
          className={`transition-opacity duration-300 motion-reduce:opacity-100 ${
            now.getSeconds() % 2 === 0 ? "opacity-100" : "opacity-30"
          }`}
        >
          :
        </span>
        {minute}
      </span>
      {period ? (
        <span className="mt-1.5 text-xs font-semibold uppercase tracking-wider text-white/70">
          {period}
        </span>
      ) : null}
    </span>
  );
}

const TOTAL = 4;

export function Hero() {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const paused = userPaused || hovered || focused || reducedMotion;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(query.matches);
    const onChange = () => setReducedMotion(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % TOTAL), AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [index, paused]);

  const goTo = useCallback((next: number) => setIndex((next + TOTAL) % TOTAL), []);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="iAURA highlights"
      className="relative bg-slate-950 text-white"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
      onTouchStart={(event) => {
        const touch = event.touches[0];
        touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start) return;
        const touch = event.changedTouches[0];
        if (!touch) return;
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(index + (dx < 0 ? 1 : -1));
      }}
    >
      <div className="grid" aria-live={paused ? "polite" : "off"}>
        <Slide index={0} total={TOTAL} active={index === 0} background={BG_BRAND}>
          <div className="mx-auto flex max-w-7xl flex-col items-center gap-10 px-5 py-9 sm:px-8 md:flex-row md:py-16">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-green">
                iAURA · Sunyani, Ghana
              </p>
              <h1 className="mt-3 font-display text-[2.4rem] font-extrabold leading-[1.04] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
                Shop Smarter,
                <br />
                <span className="text-brand-green">Live Better.</span>
              </h1>
              <p className="mt-4 max-w-md text-[0.95rem] text-white/80 sm:text-lg">
                Phones, accessories and repairs, all in one place in Sunyani.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-green px-6 py-3.5 text-sm font-bold text-brand-green-foreground transition-[filter] hover:brightness-110 sm:text-base"
                >
                  Shop now <ArrowRight className="size-4" />
                </Link>
                <Link
                  to="/repairs"
                  className="inline-flex items-center rounded-xl border border-white/40 px-6 py-3.5 text-sm font-semibold transition-colors hover:bg-white/10 sm:text-base"
                >
                  Book a repair
                </Link>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="hero-scene hidden min-w-0 flex-1 justify-center md:flex"
            >
              <div className="hero-stage relative h-[480px] w-[460px] max-w-full">
                <div className="hero-float-b absolute left-2 top-36 h-60 w-36 rounded-[26px] bg-gradient-to-br from-brand-green to-emerald-700 shadow-2xl [transform:translateZ(-60px)]">
                  <span className="absolute left-4 top-5 h-2.5 w-3/4 rounded bg-slate-950/50" />
                  <span className="absolute bottom-5 left-4 font-display text-sm font-extrabold text-slate-950">
                    Power
                  </span>
                </div>
                <div className="hero-float-a absolute left-32 top-8 h-[420px] w-52 rounded-[40px] border-2 border-white/15 bg-gradient-to-br from-zinc-800 to-slate-950 shadow-2xl [transform:translateZ(60px)]">
                  <span className="absolute inset-3.5 rounded-[28px] bg-gradient-to-b from-fuchsia-600/80 via-brand-purple to-slate-950" />
                  <span className="absolute left-1/2 top-5 h-4 w-16 -translate-x-1/2 rounded-full bg-slate-950" />
                  <span className="absolute inset-x-0 top-36 text-center font-display text-3xl font-extrabold">
                    i<span className="text-brand-green">AURA</span>
                  </span>
                </div>
                <div className="hero-float-c absolute left-72 top-56 h-44 w-36 rounded-[34px] bg-gradient-to-br from-white to-purple-200 shadow-2xl [transform:translateZ(130px)]">
                  <span className="absolute inset-4 grid place-items-center rounded-[22px] bg-slate-950 font-display text-3xl font-extrabold text-brand-green">
                    <LiveClock />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Slide>

        <Slide index={1} total={TOTAL} active={index === 1} background={BG_REPAIR}>
          <TextSlide
            eyebrow="Repairs"
            title="Cracked screen?"
            accent="Let us look."
            text="Tell us the fault. We inspect the device and confirm the assessment and cost before any work begins."
            actions={
              <>
                <Link to="/repairs" className={BTN_PRIMARY}>
                  Book a repair <ArrowRight className="size-4" />
                </Link>
                <Link to="/track-repair" className={BTN_SECONDARY}>
                  Track a repair
                </Link>
              </>
            }
            visual={<RepairVisual />}
          />
        </Slide>

        <Slide index={2} total={TOTAL} active={index === 2} background={BG_TRADE}>
          <TextSlide
            eyebrow="Trade-in & sell"
            title="Ready for an upgrade?"
            accent="Trade in or sell."
            text="Send us your phone's details and photos. We review your request and get back to you."
            actions={
              <>
                <Link to="/trade-in" className={BTN_PRIMARY}>
                  Trade in your phone <ArrowRight className="size-4" />
                </Link>
                <Link to="/buy-sell" className={BTN_SECONDARY}>
                  Sell your phone
                </Link>
              </>
            }
            visual={<TradeVisual />}
          />
        </Slide>

        <Slide index={3} total={TOTAL} active={index === 3} background={BG_DELIVERY}>
          <TextSlide
            eyebrow="Delivery"
            title="From our shop"
            accent="to your door."
            text="Delivery in Sunyani and Accra is GH₵20, free on orders from GH₵350. Anywhere else in Ghana, we confirm the fee with you."
            actions={
              <>
                <Link to="/shop" className={BTN_PRIMARY}>
                  Shop now <ArrowRight className="size-4" />
                </Link>
                <Link to="/contact" className={BTN_SECONDARY}>
                  Contact us
                </Link>
              </>
            }
            visual={<DeliveryVisual />}
          />
        </Slide>
      </div>

      <div className="absolute inset-x-0 bottom-1 z-20 flex items-center justify-center gap-1">
        {Array.from({ length: TOTAL }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Go to slide ${i + 1} of ${TOTAL}`}
            aria-current={i === index}
            onClick={() => goTo(i)}
            className="grid size-8 place-items-center"
          >
            <span
              className={`block h-2 rounded-full transition-all ${
                i === index ? "w-6 bg-brand-green" : "w-2 bg-white/40"
              }`}
            />
          </button>
        ))}
        <button
          type="button"
          aria-label={userPaused ? "Play slideshow" : "Pause slideshow"}
          onClick={() => setUserPaused((value) => !value)}
          className="ml-1 grid size-8 place-items-center rounded-full text-white/80 hover:bg-white/10"
        >
          {userPaused ? <Play className="size-4" /> : <Pause className="size-4" />}
        </button>
      </div>

      <button
        type="button"
        aria-label="Previous slide"
        onClick={() => goTo(index - 1)}
        className="absolute left-3 top-1/2 z-20 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 lg:grid"
      >
        <ChevronLeft className="size-5" />
      </button>
      <button
        type="button"
        aria-label="Next slide"
        onClick={() => goTo(index + 1)}
        className="absolute right-3 top-1/2 z-20 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 lg:grid"
      >
        <ChevronRight className="size-5" />
      </button>
    </section>
  );
}
