import { createFileRoute, Link } from "@tanstack/react-router";
import { Container, Section, SectionHeading, PlaceholderNote } from "@/components/site/Section";
import { BUSINESS } from "@/lib/site";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About iAURA Mobile — Mobile Technology in Sunyani, Ghana" },
      {
        name: "description",
        content:
          "iAURA Mobile is a mobile technology business in Sunyani, Ghana, offering phone repairs, accessories and devices. Learn about our mission and vision.",
      },
      { property: "og:title", content: "About iAURA Mobile" },
      {
        property: "og:description",
        content: "A mobile technology business built in Sunyani, Ghana. Your Tech. Restored.",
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
            <Link to="/" className="hover:text-foreground">Home</Link> <span aria-hidden="true">/</span> About
          </nav>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">About iAURA Mobile</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {BUSINESS.name} is a mobile technology business based {BUSINESS.address.toLowerCase()}.
            We repair phones, supply accessories and devices, and are building toward a wider
            technology service for Ghana.
          </p>
        </Container>
      </div>

      <Section>
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-card)]">
            <h2 className="text-xl font-bold">Our mission</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              To give people in {BUSINESS.city} a dependable place for their mobile technology —
              honest repairs, accessories that last, and clear advice, without the guesswork.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-card)]">
            <h2 className="text-xl font-bold">Our vision</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              To build iAURA Mobile into a trusted Ghanaian mobile technology brand, and in time a
              nationwide technology marketplace serving customers across the country.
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
            ["Professional phone repairs", "Screens, batteries, charging ports, water damage and diagnostics."],
            ["Phone accessories", "Chargers, cables, cases, screen protectors, earbuds and power banks."],
            ["Devices", "Smartphones and smartwatches, checked before they reach you."],
            ["Trade-in (coming soon)", "Put the value of your old device toward your next one."],
            ["Buy & sell (coming soon)", "A safer way to sell a used device through iAURA."],
            ["Online ordering (coming soon)", "Cart, checkout and order tracking are in development."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
              <h3 className="text-base font-semibold">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold">Our story</h2>
            <div className="mt-4 space-y-4 rounded-2xl border border-dashed border-border bg-surface p-6 text-sm leading-relaxed text-muted-foreground">
              <p>
                <span className="font-semibold text-foreground">Placeholder:</span> the founding
                story, the year the business started, and the team behind iAURA Mobile will be
                published here once confirmed.
              </p>
              <p>
                Nothing about the company's history, size or achievements has been invented.
              </p>
            </div>
          </div>
          <div>
            <h2 className="text-xl font-bold">Visit us</h2>
            <div className="mt-4 rounded-2xl border border-border bg-card p-6 text-sm shadow-[var(--shadow-card)]">
              <p className="font-semibold">{BUSINESS.name}</p>
              <p className="mt-1 text-muted-foreground">{BUSINESS.address}</p>
              <p className="mt-3 text-muted-foreground">
                Phone:{" "}
                <a href={`tel:${BUSINESS.phoneTel}`} className="font-semibold text-foreground">
                  {BUSINESS.phoneDisplay}
                </a>
              </p>
              <p className="mt-3 text-muted-foreground">Opening hours: {BUSINESS.hours}</p>
            </div>
            <div className="mt-4">
              <PlaceholderNote>
                Business registration details, certifications and team profiles are left blank
                until verified information is provided.
              </PlaceholderNote>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
