import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { ArrowRight, Smartphone } from "lucide-react";

import {
  discountPercent,
  effectivePrice,
  productImage,
  productsQuery,
  type DbProduct,
} from "@/lib/catalog";
import { formatGHS } from "@/lib/site";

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
  return (
    <section
      aria-label="Welcome to iAURA"
      className={`bg-surface px-3 pt-3 sm:px-6 lg:px-8 md:pt-6 ${className ?? ""}`}
    >
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl bg-slate-950 shadow-sm md:rounded-3xl md:shadow-[var(--shadow-card)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 80% at 90% 10%, color-mix(in oklab, var(--brand-green) 30%, transparent), transparent 70%), radial-gradient(70% 90% at 0% 100%, color-mix(in oklab, var(--brand-purple) 55%, transparent), transparent 70%)",
          }}
        />
        <div className="relative px-6 py-12 sm:px-10 sm:py-16 md:px-14 md:py-20">
          <p className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl">
            iAURA
          </p>
          <h1 className="mt-4 max-w-2xl font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl md:text-5xl">
            Shop Smarter, <span className="text-brand-green">Live Better.</span>
          </h1>
          <p className="mt-4 max-w-xl text-sm text-white/80 sm:text-base">
            Phones, accessories and repairs, all in one place in Sunyani, Ghana.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-green px-6 py-3 text-sm font-bold text-brand-green-foreground transition-opacity hover:opacity-90"
            >
              Shop now <ArrowRight className="size-4" />
            </Link>
            <Link
              to="/repairs"
              className="inline-flex items-center rounded-xl border border-white/30 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Book a repair
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-4 max-w-7xl rounded-3xl bg-background px-6 py-8 shadow-[var(--shadow-card)] empty:hidden">
        <DealStrips />
      </div>
    </section>
  );
}
