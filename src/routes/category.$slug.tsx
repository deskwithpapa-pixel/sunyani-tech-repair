import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, PackageSearch } from "lucide-react";

import { Container } from "@/components/site/Section";
import { ProductGrid } from "@/components/site/ProductGrid";
import { categoryQuery } from "@/lib/catalog";
import { CATEGORIES } from "@/lib/site";

export const Route = createFileRoute("/category/$slug")({
  head: ({ params }) => {
    const known = CATEGORIES.find((c) => c.slug === params.slug);
    const name = known?.name ?? "Category";
    return {
      meta: [
        { title: `${name} | iAURA Mobile Sunyani` },
        {
          name: "description",
          content: `Shop ${name.toLowerCase()} at iAURA Mobile in Sunyani, Ghana. Phones, accessories, devices and repair parts.`,
        },
        { property: "og:title", content: `${name} | iAURA Mobile` },
      ],
    };
  },
  component: CategoryPage,
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const { data: category, isPending, isError, refetch } = useQuery(categoryQuery(slug));

  const fallback = CATEGORIES.find((c) => c.slug === slug);

  if (isPending) {
    return (
      <div className="py-10 sm:py-14">
        <Container>
          <div className="h-4 w-40 animate-pulse rounded bg-surface" />
          <div className="mt-4 h-9 w-64 animate-pulse rounded bg-surface" />
          <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-surface" />
            ))}
          </div>
        </Container>
      </div>
    );
  }

  if (isError) {
    return (
      <Container className="py-16 text-center">
        <h1 className="text-2xl font-bold">Could not load this category</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We could not reach the catalog. Please try again.
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-6 inline-flex items-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
        >
          Try again
        </button>
      </Container>
    );
  }

  if (!category) {
    return (
      <Container className="py-16 text-center">
        <h1 className="text-2xl font-bold">Category not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The category &ldquo;{slug}&rdquo; does not exist or is no longer active.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/shop"
            className="inline-flex items-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
          >
            Back to shop
          </Link>
          <Link
            to="/"
            className="inline-flex items-center rounded-xl border border-border px-6 py-3 text-sm font-semibold transition-colors hover:bg-surface"
          >
            Go home
          </Link>
        </div>
      </Container>
    );
  }

  const name = category.name || fallback?.name || "Category";
  const description = category.description || fallback?.description || "";

  return (
    <div className="py-10 sm:py-14">
      <Container>
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Home</Link>
          <ChevronRight className="size-3" aria-hidden="true" />
          <Link to="/shop" className="hover:text-foreground">Shop</Link>
          <ChevronRight className="size-3" aria-hidden="true" />
          <span className="text-foreground">{name}</span>
        </nav>

        <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">{name}</h1>
        {description ? (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>
        ) : null}

        <div className="mt-8">
          <ProductGrid
            filters={{ categoryId: category.id }}
            emptyText="No products found in this category"
            emptyIcon={<PackageSearch className="size-8" />}
          />
        </div>
      </Container>
    </div>
  );
}
