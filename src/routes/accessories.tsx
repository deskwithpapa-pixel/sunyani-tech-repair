import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { Container, Section, SectionHeading, PlaceholderNote } from "@/components/site/Section";
import { ProductGrid } from "@/components/site/ProductGrid";
import { useCategoryOptions } from "@/lib/catalog";
import { ACCESSORY_SLUGS } from "@/lib/site";

export const Route = createFileRoute("/accessories")({
  head: () => ({
    meta: [
      { title: "Phone Accessories in Sunyani | iAURA Mobile" },
      {
        name: "description",
        content:
          "Chargers, cables, phone cases, screen protectors, earbuds, power banks and smartwatches at iAURA Mobile in Sunyani, Ghana.",
      },
      { property: "og:title", content: "Phone Accessories | iAURA Mobile" },
      {
        property: "og:description",
        content: "Quality chargers, cables, cases, earbuds and power banks in Sunyani, Ghana.",
      },
    ],
  }),
  component: AccessoriesPage,
});

function AccessoriesPage() {
  const { categories } = useCategoryOptions();

  const accessoryCategories = categories.filter((c) => ACCESSORY_SLUGS.includes(c.slug));
  const accessoryIds = accessoryCategories.map((c) => c.id).filter((id): id is string => Boolean(id));

  return (
    <>
      <div className="border-b border-border bg-surface">
        <Container className="py-12 sm:py-16">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
          >
            <Link to="/" className="hover:text-foreground">Home</Link>
            <ChevronRight className="size-3" aria-hidden="true" />
            <span className="text-foreground">Accessories</span>
          </nav>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Accessories</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Everything that keeps your device charged, protected and connected — picked for
            durability rather than the lowest price.
          </p>
        </Container>
      </div>

      {accessoryCategories.length > 0 ? (
        <Section>
          <SectionHeading eyebrow="Categories" title="What we stock" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {accessoryCategories.map((c) => (
              <Link
                key={c.slug}
                to="/category/$slug"
                params={{ slug: c.slug }}
                className="group rounded-2xl border border-border bg-card p-5 text-center shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-lift)]"
              >
                <span className="text-3xl" aria-hidden="true">{c.emoji}</span>
                <p className="mt-3 text-sm font-semibold">{c.name}</p>
                {c.description ? (
                  <p className="mt-1 text-xs leading-snug text-muted-foreground">{c.description}</p>
                ) : null}
              </Link>
            ))}
          </div>
        </Section>
      ) : null}

      <Section muted>
        <SectionHeading
          eyebrow="Catalog preview"
          title="Accessory listings"
          description="Everything currently published in the accessory categories."
        />
        <ProductGrid
          filters={accessoryIds.length > 0 ? { categoryIds: accessoryIds } : {}}
          emptyText="No products found in the accessory categories"
        />
        <div className="mt-6">
          <PlaceholderNote>
            Stock levels and pricing are updated as inventory is verified. Message us on WhatsApp to
            confirm availability for a specific item.
          </PlaceholderNote>
        </div>
      </Section>
    </>
  );
}
