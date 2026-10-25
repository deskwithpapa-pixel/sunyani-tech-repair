import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  BadgeCheck,
  ChevronRight,
  Crown,
  Gem,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Container, Section, SectionHeading } from "@/components/site/Section";
import { ProductGrid } from "@/components/site/ProductGrid";
import {
  ORIGINALS_CATEGORIES,
  matchesOriginalsCategory,
  type OriginalsCategorySlug,
} from "@/config/categories";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/originals")({
  head: () => ({
    meta: [
      { title: "Originals | 100% Authentic Premium Tech | iAURA Mobile" },
      {
        name: "description",
        content:
          "Shop iAURA Originals: verified Apple, Samsung, premium audio and certified accessories. Every item is 100% authentic and quality guaranteed.",
      },
      { property: "og:title", content: "Originals | 100% Authentic Premium Tech" },
      {
        property: "og:description",
        content:
          "Verified Apple, Samsung, premium audio and certified accessories with a 100% authenticity guarantee.",
      },
    ],
  }),
  component: OriginalsPage,
});

const TRUST_POINTS = [
  {
    icon: ShieldCheck,
    title: "Verified authenticity",
    text: "Every unit is checked for genuine serials, seals and original accessories.",
  },
  {
    icon: Gem,
    title: "Premium condition",
    text: "New and certified pre-owned devices are graded before they reach the shelf.",
  },
  {
    icon: BadgeCheck,
    title: "Quality guaranteed",
    text: "Backed by our in-store inspection and after-sales support.",
  },
];

function OriginalsPage() {
  const [category, setCategory] = useState<OriginalsCategorySlug>("all");
  const activeCategory =
    ORIGINALS_CATEGORIES.find((option) => option.slug === category) ?? ORIGINALS_CATEGORIES[0]!;

  return (
    <>
      <div className="relative overflow-hidden bg-neutral-950 text-white">
        <div
          className="pointer-events-none absolute -left-24 top-0 size-80 rounded-full bg-amber-400/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 right-0 size-96 rounded-full bg-amber-300/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          aria-hidden="true"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, #fcd34d 1px, transparent 0)",
            backgroundSize: "30px 30px",
          }}
        />

        <Container className="relative py-12 sm:py-16 lg:py-20">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-white/60">
            <Link to="/" className="hover:text-white">Home</Link>
            <ChevronRight className="size-3" aria-hidden="true" />
            <span className="text-amber-300">Originals</span>
          </nav>

          <span className="mt-6 inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-300/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
            <Crown className="size-3.5" aria-hidden="true" />
            Pure quality collection
          </span>

          <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[1.05] text-balance sm:text-5xl lg:text-6xl">
            iAURA Originals
            <span className="mt-2 block bg-gradient-to-r from-amber-200 via-amber-300 to-yellow-500 bg-clip-text text-transparent">
              100% authentic. Nothing less.
            </span>
          </h1>

          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
            A gold-standard collection of Apple, Samsung, premium audio and certified accessories —
            hand-checked for authenticity, condition and complete accessories before we list them.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-300 px-4 py-2 text-xs font-bold text-neutral-950">
              <BadgeCheck className="size-4" aria-hidden="true" />
              100% Authentic / Quality Guaranteed
            </span>
            <a
              href="#originals-catalog"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
            >
              <Sparkles className="size-4 text-amber-300" aria-hidden="true" />
              Shop the collection
            </a>
          </div>
        </Container>
      </div>

      <Section id="originals-catalog">
        <div
          role="tablist"
          aria-label="Original product categories"
          className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {ORIGINALS_CATEGORIES.map((option) => {
            const Icon = option.icon;
            const active = option.slug === category;
            return (
              <button
                key={option.slug}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(option.slug)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm",
                  active
                    ? "border-amber-400 bg-amber-300 text-neutral-950"
                    : "border-border bg-background text-muted-foreground hover:border-amber-300 hover:text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {option.label}
              </button>
            );
          })}
        </div>

        <SectionHeading
          eyebrow="Verified collection"
          title={category === "all" ? "The Originals collection" : activeCategory.label}
          description="Each product card shows our authenticity guarantee. Where a device has multiple photos, use the arrows to browse the gallery."
        />

        <ProductGrid
          filters={{ isOriginal: true }}
          filter={(product) =>
            matchesOriginalsCategory(
              {
                name: product.name,
                brand: product.brand,
                description: product.description,
                categorySlug: product.categories?.slug ?? null,
                categoryName: product.categories?.name ?? null,
              },
              category,
            )
          }
          variant="original"
          emptyText="No Originals in this category yet. New verified stock is added regularly."
        />
      </Section>

      <Section muted>
        <SectionHeading
          align="center"
          eyebrow="Our promise"
          title="Why these are Originals"
          description="Premium devices deserve premium verification. Here is what every Originals purchase includes."
        />
        <div className="grid gap-4 sm:grid-cols-3">
          {TRUST_POINTS.map((point) => (
            <div
              key={point.title}
              className="rounded-2xl border border-amber-300/60 bg-card p-6 shadow-[var(--shadow-card)]"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-amber-300 text-neutral-950">
                <point.icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-semibold">{point.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{point.text}</p>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
