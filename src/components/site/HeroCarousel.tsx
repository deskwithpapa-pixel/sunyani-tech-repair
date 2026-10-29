import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Smartphone } from "lucide-react";

import {
  discountPercent,
  effectivePrice,
  productImage,
  productsQuery,
  type DbProduct,
} from "@/lib/catalog";
import { formatGHS } from "@/lib/site";

type HeroDestination = {
  to: "/pre-orders" | "/deals" | "/category/$slug" | "/originals" | "/shop";
  params?: { slug: string };
};

type HeroSlide = {
  id: string;
  image: string;
  alt: string;
  destination: HeroDestination;
};

const SLIDES: HeroSlide[] = [
  {
    id: "rare-imports",
    image: "/images/hero/slide-1-rare-imports.jpg",
    alt: "Rare technology and global imports available from iAURA Mobile",
    destination: { to: "/pre-orders" },
  },
  {
    id: "deals",
    image: "/images/hero/slide-2-deals.jpg",
    alt: "Current deals and price drops at iAURA Mobile",
    destination: { to: "/deals" },
  },
  {
    id: "accessories",
    image: "/images/hero/slide-3-accessories.jpg",
    alt: "Accessories and audio products available at iAURA Mobile",
    destination: { to: "/category/$slug", params: { slug: "accessories" } },
  },
  {
    id: "originals",
    image: "/images/hero/slide-4-originals.jpg",
    alt: "iAURA Originals quality products across all categories",
    destination: { to: "/originals" },
  },
  {
    id: "preorders",
    image: "/images/hero/slide-5-preorders.jpg",
    alt: "Pre-orders and special imports from iAURA Mobile",
    destination: { to: "/pre-orders" },
  },
  {
    id: "marketplace",
    image: "/images/hero/slide-6-marketplace.jpg",
    alt: "Shop the complete iAURA Mobile marketplace with confidence",
    destination: { to: "/shop" },
  },
  {
    id: "weekly-deals",
    image: "/images/hero/slide-7-weekly-deals.jpg",
    alt: "Weekly deals at iAURA Mobile",
    destination: { to: "/deals" },
  },
];

const AUTO_ADVANCE_MS = 6000;
const SWIPE_THRESHOLD_PX = 45;
const DEFAULT_SLIDE = SLIDES[0] as HeroSlide;

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
  const suppressClick = useRef(false);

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

  return (
    <section
      aria-label="Featured highlights"
      aria-roledescription="carousel"
      className={`touch-pan-y bg-surface px-3 pt-3 sm:px-6 lg:px-8 md:pt-6 ${className ?? ""}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onPointerDown={(e) => {
        pointerStart.current = e.clientX;
        suppressClick.current = false;
      }}
      onPointerUp={(e) => {
        const start = pointerStart.current;
        pointerStart.current = null;
        if (start == null) return;
        const delta = e.clientX - start;
        if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;
        suppressClick.current = true;
        if (delta < 0) next();
        else prev();
      }}
      onPointerCancel={() => {
        pointerStart.current = null;
        suppressClick.current = false;
      }}
    >
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl bg-slate-950 shadow-sm md:rounded-3xl md:shadow-[var(--shadow-card)]">
        <div className="relative aspect-[1670/942] w-full overflow-hidden bg-slate-950">
          <Link
            key={slide.id}
            to={slide.destination.to}
            {...(slide.destination.params ? { params: slide.destination.params } : {})}
            draggable={false}
            onClick={(e) => {
              if (!suppressClick.current) return;
              e.preventDefault();
              suppressClick.current = false;
            }}
            className="hero-slide-in absolute inset-0 block select-none cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white/80"
            aria-label={slide.alt}
          >
            <img
              src={slide.image}
              alt={slide.alt}
              width={1670}
              height={942}
              loading={index === 0 ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
              className="size-full object-cover brightness-105 contrast-105"
            />
          </Link>

          <button
            type="button"
            aria-label="Previous slide"
            onClick={prev}
            className="absolute left-2 top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-black/65 sm:left-4 sm:size-10"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={next}
            className="absolute right-2 top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-black/65 sm:right-4 sm:size-10"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>

        <div
          className="flex items-center justify-center gap-2 bg-slate-950 px-4 py-3"
          role="tablist"
          aria-label="Choose a slide"
        >
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Show slide ${i + 1} of ${count}: ${s.alt}`}
              onClick={() => goTo(i)}
              className={`h-2.5 rounded-full transition-all ${
                i === index ? "w-8 bg-white" : "w-2.5 bg-white/40 hover:bg-white/70"
              }`}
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
