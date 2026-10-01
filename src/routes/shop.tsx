import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Container } from "@/components/site/Section";
import { ProductGrid } from "@/components/site/ProductGrid";
import { CATEGORIES } from "@/lib/site";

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
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopPage,
});

function ShopPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");

  return (
    <div className="py-10 sm:py-14">
      <Container>
        <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Home</Link> <span aria-hidden="true">/</span> Shop
        </nav>
        <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Shop</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Phones, accessories and mobile technology from iAURA Mobile.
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

        <div className="mt-6">
          <ProductGrid
            filters={{
              ...(query.trim() ? { search: query.trim() } : {}),
              ...(category === "all" ? {} : { categorySlug: category }),
            }}
            emptyText="No products match yet. Try another search or category."
          />
        </div>
      </Container>
    </div>
  );
}
