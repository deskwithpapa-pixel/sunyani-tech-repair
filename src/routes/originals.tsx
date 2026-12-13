import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, ChevronRight } from "lucide-react";

import { Container, Section } from "@/components/site/Section";
import { ProductGrid } from "@/components/site/ProductGrid";

export const Route = createFileRoute("/originals")({
  head: () => ({
    meta: [
      { title: "Originals | iAURA" },
      {
        name: "description",
        content: "Products at iAURA that carry the Original tag, all in one place.",
      },
      { property: "og:title", content: "Originals | iAURA" },
      {
        property: "og:description",
        content: "Products at iAURA that carry the Original tag, all in one place.",
      },
    ],
  }),
  component: OriginalsPage,
});

function OriginalsPage() {
  return (
    <>
      <div className="border-b border-border bg-surface">
        <Container className="py-10 sm:py-14">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-muted-foreground"
          >
            <Link to="/" className="hover:text-foreground">
              Home
            </Link>
            <ChevronRight className="size-3" aria-hidden="true" />
            <span className="text-foreground">Originals</span>
          </nav>
          <div className="mt-6 flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-green text-brand-green-foreground ring-4 ring-brand-green/25">
              <BadgeCheck className="size-7" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Originals
              </h1>
              <p className="mt-1 max-w-xl text-sm text-muted-foreground sm:text-base">
                Everything here carries the Original tag. Look for it on any product.
              </p>
            </div>
          </div>
          <p className="mt-6 inline-flex items-center gap-2 text-xs text-muted-foreground">
            This is the tag:
            <span className="inline-flex items-center gap-1 rounded-md bg-brand-green px-2 py-0.5 text-[11px] font-bold text-brand-green-foreground">
              <BadgeCheck className="size-3" aria-hidden="true" />
              Original
            </span>
          </p>
        </Container>
      </div>

      <Section>
        <ProductGrid
          filters={{ isOriginal: true }}
          variant="original"
          emptyText="No Original products yet. Check back soon."
        />
      </Section>
    </>
  );
}
