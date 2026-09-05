import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Container, PlaceholderNote } from "@/components/site/Section";
import { ProductCard } from "@/components/site/ProductCard";
import { CATEGORIES, SAMPLE_PRODUCTS } from "@/lib/site";

export const Route = createFileRoute("/shop")({
  head: () => ({
    meta: [
      { title: "Shop Phones & Accessories | iAURA Mobile Sunyani" },
      {
        name: "description",
        content:
          "Browse smartphones, chargers, cables, cases, screen protectors, earbuds, power banks and smartwatches at iAURA Mobile in Sunyani, Ghana.",
      },
      { property: "og:title", content: "Shop | iAURA Mobile" },
      {
        property: "og:description",
        content: "Phones, accessories and mobile technology from iAURA Mobile, Sunyani.",
      },
    ],
  }),
  component: ShopPage,
});

function ShopPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");

  const products = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SAMPLE_PRODUCTS.filter(
      (p) =>
        (category === "all" || p.category === category) &&
        (q === "" || p.name.toLowerCase().includes(q)),
    );
  }, [query, category]);

  return (
    <div className="py-10 sm:py-14">
      <Container>
        <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Home</Link> <span aria-hidden="true">/</span> Shop
        </nav>
        <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Shop</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Phones, accessories and mobile technology. The catalog below shows clearly labelled
          sample products — real stock, photos and prices are published once verified.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <label htmlFor="shop-search" className="sr-only">Search products</label>
            <input
              id="shop-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products…"
              className="h-12 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <div className="relative">
            <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <label htmlFor="shop-category" className="sr-only">Filter by category</label>
            <select
              id="shop-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-12 w-full rounded-xl border border-input bg-background pl-10 pr-8 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-64"
            >
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <p className="mt-4 text-xs text-muted-foreground" aria-live="polite">
          Showing {products.length} of {SAMPLE_PRODUCTS.length} sample products
        </p>

        {products.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
            <p className="text-sm font-semibold">No products match your search</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Try a different keyword or category.
            </p>
            <button
              type="button"
              onClick={() => { setQuery(""); setCategory("all"); }}
              className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}

        <div className="mt-8">
          <PlaceholderNote>
            Cart, wishlist and product detail pages are prepared but not yet connected to a live
            catalog or checkout.
          </PlaceholderNote>
        </div>
      </Container>
    </div>
  );
}
