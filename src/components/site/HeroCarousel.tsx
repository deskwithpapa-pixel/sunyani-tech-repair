import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe2,
  Package,
  Percent,
  Plane,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wrench,
  Zap,
} from "lucide-react";

import devicesImage from "@/assets/hero-devices.jpg";
import powerBankImage from "@/assets/p-powerbank.jpg";
import workshopImage from "@/assets/workshop.jpg";
import {
  discountPercent,
  effectivePrice,
  productImage,
  productsQuery,
  type DbProduct,
} from "@/lib/catalog";
import { formatGHS } from "@/lib/site";
import { cn } from "@/lib/utils";

type Slide = {
  id: string;
  eyebrow: string;
  title: string;
  highlight: string;
  text: string;
  primary: {
    label: string;
    to: "/shop" | "/deals" | "/repairs" | "/pre-orders" | "/category/$slug";
    params?: { slug: string };
  };
  secondary: {
    label: string;
    to: "/shop" | "/deals" | "/repairs" | "/pre-orders" | "/category/$slug";
    params?: { slug: string };
  };
  image: string;
  alt: string;
  icon: typeof Smartphone;
  badge?: string;
  countdown?: boolean;
  theme?: "preorder";
};

const SLIDES: Slide[] = [
  {
    id: "global-preorders",
    theme: "preorder",
    eyebrow: "Global Pre-Orders",
    title: "Rare tech,",
    highlight: "delivered to Ghana.",
    text: "Hard-to-find devices sourced from verified global warehouses and delivered to Sunyani — with a clear landed price and a real delivery window.",
    primary: { label: "Explore Rare Imports", to: "/pre-orders" },
    secondary: { label: "Shop in-stock tech", to: "/shop" },
    image: "/images/pre-order-hero-optimized.png",
    alt: "Rare imported tech available through iAURA Global Pre-Orders",
    icon: Globe2,
    badge: "🌍 Ghana Exclusive: Hard-to-Find Tech Pre-Orders",
  },
  {
    id: "flash-sale",
    eyebrow: "Flash Sale",
    title: "Prices dropped,",
    highlight: "right now.",
    text: "Limited-time price cuts on phones, audio and accessories. Grab them before the count hits zero.",
    primary: { label: "Shop flash deals", to: "/deals" },
    secondary: { label: "All products", to: "/shop" },
    image: powerBankImage,
    alt: "Power bank and charging accessories on flash sale",
    icon: Zap,
    badge: "Flash Sale",
    countdown: true,
  },
  {
    id: "weekly-deals",
    eyebrow: "Hot Weekly Deals",
    title: "Accessories & audio,",
    highlight: "for less.",
    text: "Chargers, cases, earbuds and power banks at a discount while stocks last in Sunyani.",
    primary: { label: "Browse weekly deals", to: "/deals" },
    secondary: { label: "Shop everything", to: "/shop" },
    image: devicesImage,
    alt: "Mobile devices and accessories on display",
    icon: Percent,
    badge: "Best prices",
  },
  {
    id: "tech-repairs",
    eyebrow: "Tech Repairs & Diagnostics",
    title: "Certified screen &",
    highlight: "battery swaps.",
    text: "Free diagnostics on cracked screens, fading batteries and charging faults. You approve the cost before we start.",
    primary: { label: "Book a repair", to: "/repairs" },
    secondary: { label: "Browse phones", to: "/category/$slug", params: { slug: "smartphones" } },
    image: workshopImage,
    alt: "Technician replacing a smartphone screen at the iAURA Mobile workshop",
    icon: Wrench,
    badge: "Walk-in diagnostics",
  },
];

const AUTO_ADVANCE_MS = 6000;
const SWIPE_THRESHOLD_PX = 45;
const DEFAULT_SLIDE = SLIDES[0] as Slide;

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Counts down to the next local midnight — the flash sale window. */
function useCountdown() {
  const [left, setLeft] = useState({ h: "00", m: "00", s: "00" });

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(24, 0, 0, 0);
      const diff = Math.max(0, end.getTime() - now.getTime());
      setLeft({
        h: String(Math.floor(diff / 3_600_000)).padStart(2, "0"),
        m: String(Math.floor((diff % 3_600_000) / 60_000)).padStart(2, "0"),
        s: String(Math.floor((diff % 60_000) / 1000)).padStart(2, "0"),
      });
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  return left;
}

function StripCard({ product }: { product: DbProduct }) {
  const price = effectivePrice(product);
  const discount = discountPercent(product);
  const image = productImage(product);
  const out = product.stock_quantity <= 0;

  return (
    <Link
      to="/product/$slug"
      params={{ slug: product.slug }}
      className="group w-44 shrink-0 snap-start rounded-2xl bg-background p-3 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-lift)] sm:w-52"
    >
      <div className="relative aspect-square overflow-hidden rounded-xl bg-surface">
        {image ? (
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <span className="grid size-full place-items-center text-muted-foreground">
            <Smartphone className="size-7" />
          </span>
        )}
        {discount > 0 ? (
          <span className="absolute right-2 top-2 rounded-md bg-brand-green px-1.5 py-0.5 text-[10px] font-bold text-brand-green-foreground">
            -{discount}%
          </span>
        ) : null}
        {out ? (
          <span className="absolute bottom-2 left-2 rounded-md bg-ink/85 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
            Out of stock
          </span>
        ) : null}
      </div>
      <p className="mt-3 truncate text-sm font-semibold">{product.name}</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <span className="whitespace-nowrap text-sm font-bold">{formatGHS(price)}</span>
        {discount > 0 ? (
          <span className="whitespace-nowrap text-[11px] text-muted-foreground line-through">
            {formatGHS(product.price)}
          </span>
        ) : null}
      </p>
    </Link>
  );
}

type Strip = { id: string; title: string; subtitle: string; items: DbProduct[] };

/**
 * Multi-strip deal rows (flash sale, weekly deals, new arrivals).
 * Built from the live catalog — a row is dropped when it would repeat the
 * exact same products as the row above it.
 */
function useDealStrips() {
  const { data } = useQuery(productsQuery({ limit: 12 }));
  const products = useMemo(() => data ?? [], [data]);

  return useMemo<Strip[]>(() => {
    const discounted = products.filter((p) => discountPercent(p) > 0 || p.is_flash_deal === true);
    const featured = products.filter((p) => p.is_featured === true);
    const newest = [...products].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
    const priciest = [...products].sort((a, b) => b.price - a.price);

    const sameItems = (a: DbProduct[], b: DbProduct[]) =>
      a.length > 0 && a.length === b.length && a.every((p) => b.some((q) => q.id === p.id));

    const strips: Strip[] = [];
    const push = (strip: Strip, alternatives: DbProduct[][]) => {
      if (strip.items.length === 0) return;
      if (strips.some((s) => sameItems(s.items, strip.items))) {
        for (const alt of alternatives) {
          if (alt.length > 0 && !strips.some((s) => sameItems(s.items, alt))) {
            strip.items = alt;
            break;
          }
        }
      }
      if (strips.some((s) => sameItems(s.items, strip.items))) return;
      strips.push(strip);
    };

    push(
      {
        id: "flash-sale",
        title: discounted.length > 0 ? "Flash Sale" : "Hot right now",
        subtitle:
          discounted.length > 0 ? "Limited-time price drops" : "Featured picks at store prices",
        items: (discounted.length > 0 ? discounted : featured).slice(0, 8),
      },
      [priciest.slice(0, 8), newest.slice(0, 8)],
    );

    push(
      {
        id: "weekly-deals",
        title: "Hot Weekly Deals",
        subtitle:
          discounted.length > 0
            ? "Discounted accessories & audio gear"
            : "Top picks while stocks last",
        items: (discounted.length > 0 ? discounted : featured).slice(0, 8),
      },
      [priciest.slice(0, 8), newest.slice(0, 8)],
    );

    push(
      {
        id: "new-arrivals",
        title: "New Arrivals",
        subtitle: "Fresh in the store this week",
        items: newest.slice(0, 8),
      },
      [priciest.slice(0, 8)],
    );

    return strips;
  }, [products]);
}

function DealStrips() {
  const strips = useDealStrips();

  if (strips.length === 0) return null;

  return (
    <div className="mt-8 space-y-8">
      {strips.map((strip) => (
        <div key={strip.id}>
          <div className="flex items-end justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-extrabold sm:text-xl">{strip.title}</h3>
              <p className="text-xs text-muted-foreground">{strip.subtitle}</p>
            </div>
            <Link
              to={strip.id === "new-arrivals" ? "/shop" : "/deals"}
              className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              View all <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="-mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
            {strip.items.map((p) => (
              <StripCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function HeroCarousel({ className }: { className?: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const pointerStart = useRef<number | null>(null);
  const { h, m, s } = useCountdown();

  const count = SLIDES.length;

  const goTo = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);
  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  useEffect(() => {
    if (paused || prefersReducedMotion()) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), AUTO_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [index, paused, count]);

  const slide = SLIDES[index] ?? DEFAULT_SLIDE;
  const Icon = slide.icon;
  const isPreorder = slide.theme === "preorder";

  return (
    <section
      aria-label="Featured highlights"
      aria-roledescription="carousel"
      className={cn("bg-surface px-3 pt-3 sm:px-6 lg:px-8 md:pt-6", className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onPointerDown={(e) => {
        pointerStart.current = e.clientX;
      }}
      onPointerUp={(e) => {
        const start = pointerStart.current;
        pointerStart.current = null;
        if (start == null) return;
        const delta = e.clientX - start;
        if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;
        if (delta < 0) next();
        else prev();
      }}
      onPointerCancel={() => {
        pointerStart.current = null;
      }}
    >
      <div
        className={cn(
          "relative mx-auto max-w-7xl overflow-hidden rounded-2xl shadow-sm md:rounded-3xl md:shadow-[var(--shadow-card)]",
          isPreorder
            ? "bg-gradient-to-br from-indigo-950 via-purple-900 to-fuchsia-800"
            : "bg-background",
        )}
      >
        {isPreorder ? (
          <>
            <div
              className="pointer-events-none absolute -left-20 -top-20 size-64 rounded-full bg-amber-300/20 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-24 right-0 size-72 rounded-full bg-fuchsia-500/25 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.12]"
              aria-hidden="true"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
                backgroundSize: "24px 24px",
              }}
            />
          </>
        ) : (
          <>
            <div
              className="pointer-events-none absolute -left-16 -top-16 size-48 rounded-full bg-brand-green/20 blur-2xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute bottom-0 right-0 size-56 rounded-full bg-primary/10 blur-3xl"
              aria-hidden="true"
            />
          </>
        )}

        <button
          type="button"
          aria-label="Previous slide"
          onClick={prev}
          className={cn(
            "absolute left-3 top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full shadow-[var(--shadow-card)] transition-transform hover:scale-105 sm:left-4 sm:size-10",
            isPreorder
              ? "bg-amber-300 text-indigo-950"
              : "bg-brand-green text-brand-green-foreground",
          )}
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          aria-label="Next slide"
          onClick={next}
          className={cn(
            "absolute right-3 top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full shadow-[var(--shadow-card)] transition-transform hover:scale-105 sm:right-4 sm:size-10",
            isPreorder
              ? "bg-amber-300 text-indigo-950"
              : "bg-brand-green text-brand-green-foreground",
          )}
        >
          <ChevronRight className="size-5" />
        </button>

        <div
          key={slide.id}
          className="grid items-center gap-4 px-4 py-6 sm:px-8 md:gap-8 lg:grid-cols-2 lg:gap-12 lg:px-12 lg:py-14"
        >
          <div className="relative">
            <span
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider",
                isPreorder
                  ? "border border-white/20 bg-white/10 text-white backdrop-blur-sm"
                  : "bg-brand-green/15 text-brand-green",
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              {slide.eyebrow}
            </span>

            {slide.badge ? (
              <span
                className={cn(
                  "mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider",
                  isPreorder
                    ? "bg-amber-300 text-indigo-950"
                    : "bg-destructive text-destructive-foreground",
                )}
              >
                {isPreorder ? (
                  <Globe2 className="size-3.5" aria-hidden="true" />
                ) : (
                  <Zap className="size-3.5" aria-hidden="true" />
                )}
                {slide.badge}
              </span>
            ) : null}

            <h2
              className={cn(
                "mt-3 font-display text-2xl font-extrabold leading-[1.1] text-balance sm:text-3xl md:mt-4 md:text-4xl lg:text-5xl",
                isPreorder && "text-white",
              )}
            >
              {slide.title}
              <br />
              <span className={isPreorder ? "text-amber-300" : "text-primary"}>{slide.highlight}</span>
            </h2>

            <p
              className={cn(
                "mt-2 max-w-md text-xs leading-relaxed sm:text-sm md:mt-4 md:text-base",
                isPreorder ? "text-white/75" : "text-muted-foreground",
              )}
            >
              {slide.text}
            </p>

            {slide.countdown ? (
              <div className="mt-5 inline-flex items-center gap-3 rounded-2xl bg-surface px-4 py-3">
                <Clock className="size-4 text-brand-green" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Ends in
                </span>
                <span className="font-mono text-lg font-bold tabular-nums">
                  {h}:{m}:{s}
                </span>
              </div>
            ) : null}

            {isPreorder ? (
              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  { icon: Clock, text: "7-21 day window" },
                  { icon: Package, text: "Landed price included" },
                  { icon: ShieldCheck, text: "Verified imports" },
                  { icon: Plane, text: "Global warehouse" },
                ].map((item) => (
                  <span
                    key={item.text}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm"
                  >
                    <item.icon className="size-3.5" aria-hidden="true" />
                    {item.text}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-2 md:mt-6 md:gap-3">
              <Link
                to={slide.primary.to}
                {...(slide.primary.params ? { params: slide.primary.params } : {})}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-transform hover:scale-[1.02] active:scale-[0.98] md:px-6 md:py-3 md:text-sm",
                  isPreorder
                    ? "bg-amber-300 text-indigo-950"
                    : "bg-primary text-primary-foreground",
                )}
              >
                {slide.primary.label}
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to={slide.secondary.to}
                {...(slide.secondary.params ? { params: slide.secondary.params } : {})}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-colors md:px-6 md:py-3 md:text-sm",
                  isPreorder
                    ? "border border-white/25 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20"
                    : "border border-border bg-background hover:bg-surface",
                )}
              >
                {slide.secondary.label}
              </Link>
            </div>
          </div>

          <div
            className={cn(
              "relative overflow-hidden rounded-2xl",
              isPreorder ? "bg-white/5 ring-1 ring-white/15" : "bg-surface",
            )}
          >
            <img
              src={slide.image}
              alt={slide.alt}
              loading="lazy"
              className={cn("aspect-[4/3] w-full object-cover", isPreorder && "opacity-95")}
            />
            {isPreorder ? (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-indigo-950/80 to-transparent" />
            ) : null}
          </div>
        </div>

        <div
          className="flex items-center justify-center gap-2 px-6 pb-8"
          role="tablist"
          aria-label="Choose a slide"
        >
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={s.eyebrow}
              onClick={() => goTo(i)}
              className={cn(
                "h-2.5 rounded-full transition-all",
                i === index
                  ? isPreorder
                    ? "w-8 bg-amber-300"
                    : "w-8 bg-brand-green"
                  : isPreorder
                    ? "w-2.5 bg-white/40 hover:bg-amber-300/70"
                    : "w-2.5 bg-input hover:bg-brand-green/50",
              )}
            />
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-7xl rounded-3xl bg-background px-6 py-8 shadow-[var(--shadow-card)]">
        <DealStrips />
      </div>
    </section>
  );
}
