import { Link } from "@tanstack/react-router";
import { Heart, ShoppingCart } from "lucide-react";
import type { Product } from "@/lib/site";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)] transition-shadow duration-200 hover:shadow-[var(--shadow-lift)]">
      <div className="relative grid aspect-square place-items-center bg-surface text-5xl">
        <span aria-hidden="true">{product.emoji}</span>
        <span className="absolute left-3 top-3 rounded-full bg-brand-green px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-brand-green-foreground">
          Sample
        </span>
        <button
          type="button"
          aria-label={`Add ${product.name} to wishlist`}
          className="absolute right-3 top-3 grid size-9 place-items-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:text-primary"
        >
          <Heart className="size-4" />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="text-sm font-semibold leading-snug">{product.name}</h3>
        <p className="text-sm text-muted-foreground">
          {product.price === null ? "Price on request" : `GHS ${product.price}`}
        </p>
        <div className="mt-auto flex gap-2 pt-2">
          <Link
            to="/shop"
            className="flex-1 rounded-xl border border-border px-3 py-2 text-center text-xs font-semibold transition-colors hover:bg-surface"
          >
            Details
          </Link>
          <button
            type="button"
            aria-label={`Add ${product.name} to cart`}
            className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground transition-opacity hover:opacity-90"
          >
            <ShoppingCart className="size-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
