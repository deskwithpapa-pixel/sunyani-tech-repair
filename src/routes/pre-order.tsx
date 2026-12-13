import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { ChevronRight, MessageCircle } from "lucide-react";

import { Container, Section } from "@/components/site/Section";
import { ProductGrid } from "@/components/site/ProductGrid";
import { PreOrderRequestForm } from "@/components/site/PreOrderRequestForm";
import { whatsappLink } from "@/lib/site";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/pre-order")({
  validateSearch: (search: Record<string, unknown>): { item?: string; product?: string } => {
    const out: { item?: string; product?: string } = {};
    const item = search["item"];
    const product = search["product"];
    if (typeof item === "string" && item.trim()) out.item = item.trim().slice(0, 200);
    if (typeof product === "string" && UUID_RE.test(product)) out.product = product;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Pre-order | iAURA" },
      {
        name: "description",
        content: "Can't find it in the shop? Ask iAURA to bring it in. Message us on WhatsApp.",
      },
      { property: "og:title", content: "Pre-order | iAURA" },
      {
        property: "og:description",
        content: "Can't find it in the shop? Ask iAURA to bring it in.",
      },
    ],
  }),
  component: PreOrdersPage,
});

const STEPS = [
  {
    title: "Tell us what you want",
    text: "Send us the product, colour and any details on WhatsApp.",
  },
  { title: "We reply", text: "We come back to you with availability, price and delivery time." },
  { title: "We bring it in", text: "We let you know when it arrives." },
];

const ASK_LINK = whatsappLink(
  "[PRE-ORDER] Hello iAURA, I'd like to pre-order: (product, colour, any details). Please tell me the availability, price and delivery time.",
);

function PreOrdersPage() {
  const { item, product } = Route.useSearch();

  useEffect(() => {
    if (item || product) {
      document.getElementById("request")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [item, product]);

  return (
    <>
      <div className="bg-slate-950 text-white">
        <Container className="py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-white/60">
            <Link to="/" className="hover:text-white">
              Home
            </Link>
            <ChevronRight className="size-3" aria-hidden="true" />
            <span className="text-white">Pre-order</span>
          </nav>
          <h1 className="mt-6 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Pre-order
          </h1>
          <p className="mt-2 max-w-xl text-sm text-white/70 sm:text-base">
            Pick from what we have posted, or ask us to bring in something else.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#request"
              className="inline-flex items-center rounded-full bg-brand-green px-5 py-2.5 text-sm font-bold text-brand-green-foreground transition-opacity hover:opacity-90"
            >
              Request an item
            </a>
            <a
              href={ASK_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              Ask on WhatsApp
            </a>
          </div>
        </Container>
      </div>

      <Section>
        <h2 className="mb-6 font-display text-xl font-bold sm:text-2xl">Available to pre-order</h2>
        <ProductGrid
          filters={{ isPreorder: true }}
          variant="preorder"
          emptyText="Nothing posted for pre-order right now. Use the form below to ask for what you want."
        />
      </Section>

      <Section muted id="request">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="font-display text-xl font-bold sm:text-2xl">How it works</h2>
            <ol className="mt-5 space-y-4">
              {STEPS.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold">{step.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <PreOrderRequestForm
            key={`${item ?? ""}-${product ?? ""}`}
            initialItem={item}
            productId={product}
          />
        </div>
      </Section>
    </>
  );
}
