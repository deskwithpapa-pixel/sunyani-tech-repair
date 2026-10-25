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
  Truck,
  Wallet,
  Wrench,
  Zap,
} from "lucide-react";

import afterImage from "@/assets/after.jpg";
import beforeImage from "@/assets/before.jpg";
import devicesImage from "@/assets/hero-devices.jpg";
import heroCollageImage from "@/assets/hero-collage.jpg";
import cableImage from "@/assets/p-cable.jpg";
import caseImage from "@/assets/p-case.jpg";
import earbudsImage from "@/assets/p-earbuds.jpg";
import phoneImage from "@/assets/p-phone.jpg";
import powerBankImage from "@/assets/p-powerbank.jpg";
import watchImage from "@/assets/p-watch.jpg";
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

type Destination = {
  label: string;
  to:
    | "/shop"
    | "/deals"
    | "/repairs"
    | "/pre-order"
    | "/originals"
    | "/contact"
    | "/category/$slug";
  params?: { slug: string };
};

type SlideTheme = "preorder" | "flash" | "weekly" | "repair" | "originals" | "momo";

type CollageItem = { name: string; image: string };

type Slide = {
  id: string;
  theme: SlideTheme;
  eyebrow: string;
  title: string;
  highlight: string;
  text: string;
  primary: Destination;
  secondary: Destination;
  items: CollageItem[];
  icon: typeof Smartphone;
  badge: string;
  countdown?: boolean;
  features: { icon: typeof Smartphone; text: string }[];
};

const SLIDES: Slide[] = [
  {
    id: "global-preorders",
    theme: "preorder",
    eyebrow: "Global Pre-Orders",
    title: "Rare tech,",
    highlight: "delivered to Ghana.",
    text: "Hard-to-find devices sourced from verified global warehouses and delivered to Sunyani — with a clear landed price and a real delivery window.",
    primary: { label: "Explore Rare Imports", to: "/pre-order" },
    secondary: { label: "Shop in-stock tech", to: "/shop" },
    items: [
      { name: "iPhone 17 Pro", image: phoneImage },
      { name: "Galaxy S25 Ultra", image: devicesImage },
      { name: "MacBook Air M4", image: heroCollageImage },
      { name: "Pixel 10 Pro", image: phoneImage },
      { name: "Apple Watch Ultra 2", image: watchImage },
      { name: "DJI Pocket 3", image: devicesImage },
      { name: "AirPods Pro 2", image: earbudsImage },
    ],
    icon: Globe2,
    badge: "🌍 Ghana Exclusive: Hard-to-Find Tech Pre-Orders",
    features: [
      { icon: Clock, text: "7-21 day window" },
      { icon: Package, text: "Landed price included" },
      { icon: ShieldCheck, text: "Verified imports" },
      { icon: Plane, text: "Global warehouse" },
    ],
  },
  {
    id: "flash-sale",
    theme: "flash",
    eyebrow: "Flash Sale",
    title: "Prices dropped,",
    highlight: "right now.",
    text: "Limited-time price cuts on phones, audio and accessories. Grab them before the count hits zero.",
    primary: { label: "Shop flash deals", to: "/deals" },
    secondary: { label: "All products", to: "/shop" },
    items: [
      { name: "Galaxy S25 Ultra", image: phoneImage },
      { name: "iPhone 16 Pro", image: phoneImage },
      { name: "Sony XM6 Earbuds", image: earbudsImage },
      { name: "Anker 737 Power Bank", image: powerBankImage },
      { name: "240W USB-C Cable", image: cableImage },
      { name: "MagSafe Clear Case", image: caseImage },
      { name: "JBL Party Speaker", image: devicesImage },
    ],
    icon: Zap,
    badge: "Flash Sale",
    countdown: true,
    features: [
      { icon: Zap, text: "Limited stock" },
      { icon: ShieldCheck, text: "Verified deals" },
      { icon: Truck, text: "Fast delivery" },
    ],
  },
  {
    id: "weekly-deals",
    theme: "weekly",
    eyebrow: "Hot Weekly Deals",
    title: "Accessories & audio,",
    highlight: "for less.",
    text: "Chargers, cases, earbuds and power banks at a discount while stocks last in Sunyani.",
    primary: { label: "Browse weekly deals", to: "/deals" },
    secondary: { label: "Shop everything", to: "/shop" },
    items: [
      { name: "AirPods Pro 2", image: earbudsImage },
      { name: "65W GaN Charger", image: cableImage },
      { name: "20K Power Bank", image: powerBankImage },
      { name: "USB-C Fast Cable", image: cableImage },
      { name: "Premium Watch Strap", image: watchImage },
      { name: "Shockproof Clear Case", image: caseImage },
      { name: "Portable Speaker", image: devicesImage },
    ],
    icon: Percent,
    badge: "Best prices",
    features: [
      { icon: Package, text: "Best sellers" },
      { icon: ShieldCheck, text: "Genuine stock" },
      { icon: Truck, text: "Same-day options" },
    ],
  },
  {
    id: "tech-repairs",
    theme: "repair",
    eyebrow: "Tech Repairs & Diagnostics",
    title: "Certified screen &",
    highlight: "battery swaps.",
    text: "Free diagnostics on cracked screens, fading batteries and charging faults. You approve the cost before we start.",
    primary: { label: "Book a repair", to: "/repairs" },
    secondary: { label: "Browse phones", to: "/category/$slug", params: { slug: "smartphones" } },
    items: [
      { name: "Screen Replacement", image: afterImage },
      { name: "Battery Swap", image: beforeImage },
      { name: "Charging Port Repair", image: workshopImage },
      { name: "Water Damage Fix", image: workshopImage },
      { name: "Camera Repair", image: phoneImage },
      { name: "Data Recovery", image: devicesImage },
      { name: "Free Diagnostics", image: workshopImage },
    ],
    icon: Wrench,
    badge: "Walk-in diagnostics",
    features: [
      { icon: Wrench, text: "Free diagnostics" },
      { icon: Clock, text: "Same-day repairs" },
      { icon: ShieldCheck, text: "Approved costs" },
    ],
  },
  {
    id: "originals",
    theme: "originals",
    eyebrow: "iAURA Originals",
    title: "Pure quality,",
    highlight: "no compromises.",
    text: "100% authentic flagship devices with verified seals, genuine accessories and a one-month warranty on every order.",
    primary: { label: "Shop Originals", to: "/originals" },
    secondary: { label: "View flagship deals", to: "/deals" },
    items: [
      { name: "iPhone 16 Pro Max", image: phoneImage },
      { name: "Apple Watch Ultra 2", image: watchImage },
      { name: "AirPods Pro 2", image: earbudsImage },
      { name: "Galaxy S25 Ultra", image: phoneImage },
      { name: "Galaxy Watch 7", image: watchImage },
      { name: "MagSafe Case", image: caseImage },
      { name: "MagSafe Charger", image: cableImage },
    ],
    icon: Sparkles,
    badge: "100% Authentic · Quality Guaranteed",
    features: [
      { icon: ShieldCheck, text: "100% authentic" },
      { icon: Sparkles, text: "Sealed devices" },
      { icon: Package, text: "1-month warranty" },
    ],
  },
  {
    id: "momo-delivery",
    theme: "momo",
    eyebrow: "MoMo & Local Delivery",
    title: "Pay your way,",
    highlight: "delivered fast.",
    text: "Secure Mobile Money checkout, pay on delivery options and fast doorstep dispatch across Sunyani, Accra and Kumasi.",
    primary: { label: "Shop with MoMo", to: "/shop" },
    secondary: { label: "Talk to us", to: "/contact" },
    items: [
      { name: "20,000mAh Power Bank", image: powerBankImage },
      { name: "65W Fast Charger", image: cableImage },
      { name: "Wireless Earbuds", image: earbudsImage },
      { name: "USB-C Fast Cable", image: cableImage },
      { name: "Dual Car Charger", image: powerBankImage },
      { name: "Shockproof Case", image: caseImage },
      { name: "Smart Watch Strap", image: watchImage },
    ],
    icon: Wallet,
    badge: "MoMo · Pay on Delivery · Same-Day Dispatch",
    features: [
      { icon: Wallet, text: "MoMo accepted" },
      { icon: Truck, text: "Same-day delivery" },
      { icon: Package, text: "Pay on delivery" },
    ],
  },
];

type ThemeStyle = {
  shell: string;
  accent: string;
  badge: string;
  dot: string;
  glowA: string;
  glowB: string;
};

const THEME_STYLES: Record<SlideTheme, ThemeStyle> = {
  preorder: {
    shell: "bg-gradient-to-br from-indigo-950 via-purple-900 to-fuchsia-800",
    accent: "text-amber-300",
    badge: "bg-amber-300 text-indigo-950",
    dot: "bg-amber-300",
    glowA: "bg-amber-300/20",
    glowB: "bg-fuchsia-500/25",
  },
  flash: {
    shell: "bg-gradient-to-br from-rose-950 via-red-800 to-orange-600",
    accent: "text-yellow-300",
    badge: "bg-yellow-300 text-rose-950",
    dot: "bg-yellow-300",
    glowA: "bg-yellow-300/25",
    glowB: "bg-orange-400/25",
  },
  weekly: {
    shell: "bg-gradient-to-br from-emerald-950 via-teal-800 to-lime-700",
    accent: "text-lime-300",
    badge: "bg-lime-300 text-emerald-950",
    dot: "bg-lime-300",
    glowA: "bg-lime-300/20",
    glowB: "bg-teal-300/20",
  },
  repair: {
    shell: "bg-gradient-to-br from-slate-950 via-cyan-950 to-sky-700",
    accent: "text-cyan-300",
    badge: "bg-cyan-300 text-slate-950",
    dot: "bg-cyan-300",
    glowA: "bg-cyan-300/20",
    glowB: "bg-sky-400/20",
  },
  originals: {
    shell: "bg-gradient-to-br from-stone-950 via-amber-950 to-yellow-700",
    accent: "text-amber-300",
    badge: "bg-amber-300 text-stone-950",
    dot: "bg-amber-300",
    glowA: "bg-amber-300/25",
    glowB: "bg-yellow-200/20",
  },
  momo: {
    shell: "bg-gradient-to-br from-zinc-950 via-amber-800 to-yellow-600",
    accent: "text-yellow-200",
    badge: "bg-yellow-300 text-zinc-950",
    dot: "bg-yellow-300",
    glowA: "bg-yellow-300/25",
    glowB: "bg-orange-300/20",
  },
};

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

function ProductCollage({ items, accent }: { items: CollageItem[]; accent: string }) {
  const tiles = items.slice(0, 7);

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-2 shadow-2xl backdrop-blur-[2px] sm:p-3"
      aria-label="Featured product collage"
    >
      <div className="grid h-[260px] grid-cols-4 grid-rows-3 gap-1.5 sm:h-[330px] sm:gap-2 lg:h-[420px]">
        {tiles.map((item, i) => {
          const span =
            i === 0 ? "col-span-2 row-span-2" : i === 5 || i === 6 ? "col-span-2" : "";

          return (
            <div
              key={`${item.name}-${i}`}
              className={cn("relative min-h-0 overflow-hidden rounded-lg bg-white/10", span)}
            >
              <div className="absolute inset-0 brightness-110 contrast-105 saturate-110">
                <img
                  src={item.image}
                  alt={item.name}
                  loading={i < 4 ? "eager" : "lazy"}
                  className="size-full object-cover"
                />
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              <span
                className={cn(
                  "absolute inset-x-1.5 bottom-1.5 line-clamp-2 text-[8px] font-bold leading-tight text-white drop-shadow-md sm:text-[10px]",
                  i === 0 && "text-[10px] sm:text-xs",
                )}
              >
                {item.name}
              </span>
              <span
                className={cn("absolute left-1.5 top-1.5 size-1.5 rounded-full", accent)}
                aria-hidden="true"
              />
            </div>
          );
        })}
      </div>
      <span className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/20" />
    </div>
  );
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
  const style = THEME_STYLES[slide.theme];
  const BadgeIcon =
    slide.theme === "preorder"
      ? Globe2
      : slide.theme === "originals"
        ? ShieldCheck
        : slide.theme === "momo"
          ? Wallet
          : slide.theme === "repair"
            ? Wrench
            : slide.theme === "weekly"
              ? Percent
              : Zap;

  return (
    <section
      aria-label="Featured highlights"
      aria-roledescription="carousel"
      className={cn("touch-pan-y bg-surface px-3 pt-3 sm:px-6 lg:px-8 md:pt-6", className)}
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
          style.shell,
        )}
      >
        <div
          className={cn(
            "pointer-events-none absolute -left-20 -top-20 size-64 rounded-full blur-3xl",
            style.glowA,
          )}
          aria-hidden="true"
        />
        <div
          className={cn(
            "pointer-events-none absolute -bottom-24 right-0 size-72 rounded-full blur-3xl",
            style.glowB,
          )}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          aria-hidden="true"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />

        <button
          type="button"
          aria-label="Previous slide"
          onClick={prev}
          className={cn(
            "absolute left-3 top-1/2 z-20 grid size-9 -translate-y-1/2 place-items-center rounded-full shadow-[var(--shadow-card)] transition-transform hover:scale-105 sm:left-4 sm:size-10",
            style.badge,
          )}
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          aria-label="Next slide"
          onClick={next}
          className={cn(
            "absolute right-3 top-1/2 z-20 grid size-9 -translate-y-1/2 place-items-center rounded-full shadow-[var(--shadow-card)] transition-transform hover:scale-105 sm:right-4 sm:size-10",
            style.badge,
          )}
        >
          <ChevronRight className="size-5" />
        </button>

        <div
          key={slide.id}
          className="hero-slide-in relative z-10 grid items-center gap-6 px-4 pb-14 pt-8 sm:px-8 md:gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-12 lg:py-12"
        >
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white drop-shadow-lg backdrop-blur-sm">
              <Icon className="size-3.5" aria-hidden="true" />
              {slide.eyebrow}
            </span>

            <span
              className={cn(
                "mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider shadow-lg",
                style.badge,
              )}
            >
              <BadgeIcon className="size-3.5" aria-hidden="true" />
              {slide.badge}
            </span>

            <h2 className="mt-3 font-display text-2xl font-bold leading-[1.1] text-white drop-shadow-lg text-balance sm:text-3xl md:mt-4 md:text-4xl lg:text-5xl">
              {slide.title}
              <br />
              <span className={cn(style.accent, "drop-shadow-lg")}>{slide.highlight}</span>
            </h2>

            <p className="mt-2 max-w-md text-xs font-medium leading-relaxed text-white drop-shadow-lg sm:text-sm md:mt-4 md:text-base">
              {slide.text}
            </p>

            {slide.countdown ? (
              <div className="mt-5 inline-flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-white backdrop-blur-sm">
                <Clock className="size-4" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider text-white/80">
                  Ends in
                </span>
                <span className="font-mono text-lg font-bold tabular-nums drop-shadow-lg">
                  {h}:{m}:{s}
                </span>
              </div>
            ) : null}

            <div className="mt-5 flex flex-wrap gap-2">
              {slide.features.map((item) => (
                <span
                  key={item.text}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white drop-shadow-md backdrop-blur-sm"
                >
                  <item.icon className="size-3.5" aria-hidden="true" />
                  {item.text}
                </span>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2 md:mt-6 md:gap-3">
              <Link
                to={slide.primary.to}
                {...(slide.primary.params ? { params: slide.primary.params } : {})}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] md:px-6 md:py-3 md:text-sm",
                  style.badge,
                )}
              >
                {slide.primary.label}
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to={slide.secondary.to}
                {...(slide.secondary.params ? { params: slide.secondary.params } : {})}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 md:px-6 md:py-3 md:text-sm"
              >
                {slide.secondary.label}
              </Link>
            </div>
          </div>

          <ProductCollage items={slide.items} accent={style.dot} />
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
                  ? cn("w-8", style.dot)
                  : "w-2.5 bg-white/35 hover:bg-white/60",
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
