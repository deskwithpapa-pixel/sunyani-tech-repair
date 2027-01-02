import { createFileRoute, Link } from "@tanstack/react-router";
import { Container, Section, SectionHeading, PlaceholderNote } from "@/components/site/Section";
import { BUSINESS } from "@/lib/site";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About iAura — Shop Smarter, Live Better | Ghana" },
      {
        name: "description",
        content:
          "iAura is an emerging Ghanaian e-commerce brand offering home, kitchen, beauty, fashion, electronics and more, delivered across Ghana. Read our story.",
      },
      { property: "og:title", content: "About iAura" },
      {
        property: "og:description",
        content:
          "An emerging Ghanaian e-commerce brand. Shop Smarter, Live Better.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <>
      <div className="border-b border-border bg-surface">
        <Container className="py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground">
              Home
            </Link>{" "}
            <span aria-hidden="true">/</span> About
          </nav>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">About iAura</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            iAura is an emerging Ghanaian e-commerce brand built around a simple idea: making
            shopping smarter, easier and more convenient for everyone.
          </p>
        </Container>
      </div>

      <Section>
        <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-card)]">
          <h2 className="text-xl font-bold">Our story</h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground">
            <p>
              Our journey began with an interest in mobile technology, accessories and providing
              solutions to everyday customer needs. As our vision developed, we recognised an
              opportunity to build something bigger than a traditional technology-focused business.
            </p>
            <p>
              We envisioned a shopping platform where customers could discover different products,
              explore their options and shop conveniently from one place. That vision became iAura.
            </p>
            <p>
              Today, we are building iAura into a modern online shopping destination with ambitions
              to serve customers across Ghana and beyond.
            </p>
            <p>
              We believe shopping should be convenient, accessible, transparent and enjoyable. Every
              product, service and customer interaction should contribute to a better shopping
              experience.
            </p>
            <p>
              Our ambition is not simply to sell products. It is to build a trusted brand that makes
              everyday shopping better.
            </p>
            <p className="font-semibold text-foreground">
              Our promise is simple: Shop Smarter, Live Better.
            </p>
          </div>
        </div>
      </Section>

      <Section muted>
        <SectionHeading
          eyebrow="What we offer"
          title="Repairs, accessories, devices"
          description="Our services today, with more being added as the business grows."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            [
              "Professional phone repairs",
              "Screens, batteries, charging ports, water damage and diagnostics.",
            ],
            [
              "Phone accessories",
              "Chargers, cables, cases, screen protectors, earbuds and power banks.",
            ],
            ["Devices", "Smartphones and smartwatches, checked before they reach you."],
            ["Trade-in (coming soon)", "Put the value of your old device toward your next one."],
            ["Buy & sell (coming soon)", "A safer way to sell a used device through iAura."],
            ["Online ordering", "Add to your basket, check out and track your order."],
          ].map(([t, d]) => (
            <div
              key={t}
              className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
            >
              <h3 className="text-base font-semibold">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <div className="max-w-xl">
          <div>
            <h2 className="text-xl font-bold">Get in touch</h2>
            <div className="mt-4 rounded-2xl border border-border bg-card p-6 text-sm shadow-[var(--shadow-card)]">
              <p className="font-semibold">{BUSINESS.name}</p>
              <p className="mt-1 text-muted-foreground">Online shop, delivering across Ghana</p>
              <p className="mt-3 text-muted-foreground">
                Phone:{" "}
                <a href={`tel:${BUSINESS.phoneTel}`} className="font-semibold text-foreground">
                  {BUSINESS.phoneDisplay}
                </a>
              </p>
              <p className="mt-3 text-muted-foreground">Support hours: {BUSINESS.supportHours}</p>
            </div>
            <div className="mt-4">
              <PlaceholderNote>
                Business registration details, certifications and team profiles are left blank until
                verified information is provided.
              </PlaceholderNote>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
