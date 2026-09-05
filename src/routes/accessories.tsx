import { createFileRoute, Link } from "@tanstack/react-router";
import { Container, Section, SectionHeading, PlaceholderNote } from "@/components/site/Section";
import { ProductCard } from "@/components/site/ProductCard";
import { CATEGORIES, SAMPLE_PRODUCTS } from "@/lib/site";

export const Route = createFileRoute("/accessories")({
  head: () => ({
    meta: [
      { title: "Phone Accessories in Sunyani | iAURA Mobile" },
      {
        name: "description",
        content:
          "Chargers, cables, phone cases, screen protectors, earbuds, power banks and smartwatches at iAURA Mobile, Sunyani, Ghana.",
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

const ACCESSORY_SLUGS = ["chargers-cables", "cases", "screen-protectors", "earbuds", "power-banks", "smartwatches"];

function AccessoriesPage() {
  const accessories = SAMPLE_PRODUCTS.filter((p) => p.category !== "smartphones");

  return (
    <>
      <div className="border-b border-border bg-surface">
        <Container className="py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground">Home</Link> <span aria-hidden="true">/</span> Accessories
          </nav>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Accessories</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Everything that keeps your device charged, protected and connected — picked for
            durability rather than the lowest price.
          </p>
        </Container>
      </div>

      <Section>
        <SectionHeading eyebrow="Categories" title="What we stock" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.filter((c) => ACCESSORY_SLUGS.includes(c.slug)).map((c) => (
            <div key={c.slug} className="rounded-2xl border border-border bg-card p-5 text-center shadow-[var(--shadow-card)]">
              <span className="text-3xl" aria-hidden="true">{c.emoji}</span>
              <p className="mt-3 text-sm font-semibold">{c.name}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section muted>
        <SectionHeading
          eyebrow="Catalog preview"
          title="Sample accessory listings"
          description="Sample entries only — real products and prices follow once the catalog is verified."
        />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {accessories.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
        <div className="mt-6">
          <PlaceholderNote>No real product names, prices or stock levels have been published yet.</PlaceholderNote>
        </div>
      </Section>
    </>
  );
}
