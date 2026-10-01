import { useQuery } from "@tanstack/react-query";
import { ProductCard } from "@/components/site/ProductCard";
import { productsQuery, wishlistQuery, type ProductFilters } from "@/lib/catalog";
import { useAuth } from "@/lib/auth";

export function ProductGrid({
  filters = {},
  exclude,
  emptyText = "No products have been published yet. Check back soon.",
}: {
  filters?: ProductFilters;
  exclude?: (categorySlug: string | undefined) => boolean;
  emptyText?: string;
}) {
  const { user } = useAuth();
  const { data, isLoading, isError } = useQuery(productsQuery(filters));
  const { data: wishlist } = useQuery(wishlistQuery(user?.id ?? null));
  const saved = new Set((wishlist ?? []).map((w) => w.product_id));

  if (isLoading)
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-surface" />
        ))}
      </div>
    );
  if (isError)
    return <p className="text-sm text-destructive">Could not load products. Please refresh.</p>;

  const rows = (data ?? []).filter((p) => {
    const slug = (p as { categories?: { slug: string } | null }).categories?.slug;
    return !exclude || !exclude(slug);
  });

  if (rows.length === 0)
    return (
      <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted-foreground">
        {emptyText}
      </div>
    );

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {rows.map((p) => (
        <ProductCard key={p.id} product={p} wishlisted={saved.has(p.id)} />
      ))}
    </div>
  );
}
