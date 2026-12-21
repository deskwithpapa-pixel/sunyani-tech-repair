import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Container } from "@/components/site/Section";
import { ProductGrid } from "@/components/site/ProductGrid";
import { useCategoryOptions } from "@/lib/catalog";

export const Route = createFileRoute("/shop")({
  validateSearch: (search: Record<string, unknown>): { q?: string; category?: string } => ({
    ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"].slice(0, 80) } : {}),
    ...(typeof search["category"] === "string" && search["category"]
      ? { category: search["category"].slice(0, 80) }
      : {}),
  }),
  head: () => ({
    meta: [
      { title: "Shop Phones & Accessories | iAURA Sunyani" },
      {
        name: "description",
        content:
          "Browse phones, accessories, electronics and everyday products at iAURA, a Ghanaian online shop based in Sunyani.",
      },
      { property: "og:title", content: "Shop | iAURA" },
      {
        property: "og:description",
        content: "Phones, accessories, electronics and everyday products from iAURA, Sunyani.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopPage,
});

function ShopPage() {
  const navigate = useNavigate();
  const { q = "", category = "all" } = Route.useSearch();
  const { categories, idForSlug } = useCategoryOptions();
  const [search, setSearch] = useState(q);

  useEffect(() => {
    setSearch(q);
  }, [q]);

  useEffect(() => {
    if (search === q) return;
    const timer = window.setTimeout(() => {
      navigate({
        to: "/shop",
        search: {
          ...(search.trim() ? { q: search.trim().slice(0, 80) } : {}),
          ...(category !== "all" ? { category } : {}),
        },
        replace: true,
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search, q, category, navigate]);

  const categoryId = category === "all" ? undefined : (idForSlug(category) ?? undefined);

  return (
    <div className="py-10 sm:py-14">
      <Container>
        <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            Home
          </Link>{" "}
          <span aria-hidden="true">/</span> Shop
        </nav>
        <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Shop</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Phones, accessories, electronics and everyday products from iAURA.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <label htmlFor="shop-search" className="sr-only">
              Search products
            </label>
            <input
              id="shop-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              maxLength={80}
              placeholder="Search products…"
              className="h-12 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <div className="relative">
            <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <label htmlFor="shop-category" className="sr-only">
              Filter by category
            </label>
            <select
              id="shop-category"
              value={category}
              onChange={(e) =>
                navigate({
                  to: "/shop",
                  search: {
                    ...(search.trim() ? { q: search.trim().slice(0, 80) } : {}),
                    ...(e.target.value !== "all" ? { category: e.target.value } : {}),
                  },
                  replace: true,
                })
              }
              className="h-12 w-full rounded-xl border border-input bg-background pl-10 pr-8 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-64"
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6">
          <ProductGrid
            filters={{
              ...(q.trim() ? { search: q.trim() } : {}),
              ...(categoryId ? { categoryId } : {}),
            }}
            emptyText="No products match yet. Try another search or category."
          />
        </div>
      </Container>
    </div>
  );
}
