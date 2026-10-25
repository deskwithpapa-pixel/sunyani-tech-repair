import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { PackageSearch } from "lucide-react";

import { ProductCard } from "@/components/site/ProductCard";
import {
  productsQuery,
  wishlistQuery,
  type ProductFilters,
  type ProductWithCategory,
} from "@/lib/catalog";
import { useAuth } from "@/lib/auth";

export function ProductGrid({
  filters = {},
  exclude,
  excludeIds,
  filter,
  emptyText = "No products have been published yet. Check back soon.",
  emptyIcon,
  limit,
  variant = "default",
}: {
  filters?: ProductFilters;
  exclude?: (categorySlug: string | undefined) => boolean;
  excludeIds?: string[];
  filter?: (product: ProductWithCategory) => boolean;
  emptyText?: string;
  emptyIcon?: ReactNode;
  limit?: number;
  variant?: "default" | "original" | "preorder";
}) {
  const { user } = useAuth();
  const { data, isLoading, isError } = useQuery(productsQuery({ ...filters, ...(limit ? { limit } : {}) }));
  const { data: wishlist } = useQuery(wishlistQuery(user?.id ?? null));
  const saved = new Set((wishlist ?? []).map((w) => w.product_id));

  if (isLoading)
    return (
      <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-surface md:rounded-2xl" />
        ))}
      </div>
    );
  if (isError)
    return <p className="text-sm text-destructive">Could not load products. Please refresh.</p>;

  const rows = (data ?? []).filter((p) => {
    if (excludeIds?.includes(p.id)) return false;
    if (filter && !filter(p)) return false;
    const slug = p.categories?.slug;
    return !exclude || !exclude(slug);
  });

  if (rows.length === 0)
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-background text-muted-foreground">
          {emptyIcon ?? <PackageSearch className="size-6" />}
        </span>
        <p className="text-sm font-medium text-foreground">{emptyText}</p>
        <p className="max-w-md text-xs text-muted-foreground">
          We are restocking this category. Browse the full shop or talk to us on WhatsApp to check
          availability.
        </p>
      </div>
    );

  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
      {rows.map((p) => (
        <ProductCard key={p.id} product={p} wishlisted={saved.has(p.id)} variant={variant} />
      ))}
    </div>
  );
}
