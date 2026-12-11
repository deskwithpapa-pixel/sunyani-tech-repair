import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Percent } from "lucide-react";

import { Container, Section, SectionHeading } from "@/components/site/Section";
import { ProductGrid } from "@/components/site/ProductGrid";
import { discountPercent, productsQuery } from "@/lib/catalog";

export const Route = createFileRoute("/deals")({
  head: () => ({
    meta: [
      { title: "Weekly Deals & Discounts | iAURA Mobile Sunyani" },
      {
        name: "description",
        content:
          "Weekly deals at iAURA Mobile in Sunyani, Ghana — discounted phones, accessories, chargers and power banks while stocks last.",
      },
      { property: "og:title", content: "Weekly Deals | iAURA Mobile" },
      { property: "og:description", content: "Discounted devices and accessories, refreshed weekly." },
    ],
  }),
  component: DealsPage,
});

function DealsPage() {
  const { data: deals, isPending } = useQuery(productsQuery({ onSale: true }));
  const { data: featured } = useQuery(productsQuery({ featured: true, limit: 8 }));

  const discounted = [...(deals ?? [])].sort(
    (a, b) => discountPercent(b) - discountPercent(a),
  );
  const hasDiscounts = discounted.some((p) => discountPercent(p) > 0);

  return (
    <div className="py-10 sm:py-14">
      <Container>
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
        >
          <Link to="/" className="hover:text-foreground">Home</Link>
          <ChevronRight className="size-3" aria-hidden="true" />
          <span className="text-foreground">Weekly Deals</span>
        </nav>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Weekly Deals</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Discounted phones, accessories and repair parts at iAURA Mobile. Every price below
              is live — collect in store in Sunyani while stocks last.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 self-start rounded-xl border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-surface sm:self-auto"
          >
            Browse the full shop
          </Link>
        </div>

        <div className="mt-8">
          {isPending ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-surface" />
              ))}
            </div>
          ) : hasDiscounts ? (
            <ProductGrid filters={{ onSale: true }} emptyText="No deals are running right now" />
          ) : (
            <ProductGrid
              filters={{ featured: true, limit: 8 }}
              emptyText="No deals are running right now"
              emptyIcon={<Percent className="size-8" />}
            />
          )}
        </div>

        {deals && !hasDiscounts ? (
          <p className="mt-6 rounded-xl border border-dashed border-border bg-surface px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground">Heads up:</span> no price reductions are
            active at the moment. The products above are our current favourites — ask us on WhatsApp
            for a bundle price.
          </p>
        ) : null}
      </Container>

      <Section muted>
        <SectionHeading
          eyebrow="Always on"
          title="Free Sunyani and Accra delivery from GH₵350"
          description="Every order from GH₵350 inside Sunyani or Accra is delivered free. Add to cart and pick delivery at checkout."
        />
      </Section>
    </div>
  );
}
