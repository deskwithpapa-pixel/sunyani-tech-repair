import { createFileRoute, Link } from "@tanstack/react-router";
import { Container, Section } from "@/components/site/Section";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "Blog — Phone Care Guides | iAURA Sunyani" },
      {
        name: "description",
        content:
          "Practical guides on phone care, repairs and accessories from iAURA in Sunyani, Ghana.",
      },
      { property: "og:title", content: "iAURA Blog" },
      { property: "og:description", content: "Phone care and repair guides from iAURA, Sunyani." },
    ],
  }),
  component: BlogPage,
});

function BlogPage() {
  return (
    <>
      <div className="border-b border-border bg-surface">
        <Container className="py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground">
              Home
            </Link>{" "}
            <span aria-hidden="true">/</span> Blog
          </nav>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Blog</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Practical guides on getting more life out of your phone, choosing accessories and
            knowing when a repair is worth it.
          </p>
        </Container>
      </div>

      <Section>
        <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-[var(--shadow-card)]">
          <h2 className="text-lg font-semibold">Our first guides are on the way</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            In the meantime, ask us anything about your phone on WhatsApp or visit the shop in
            Sunyani.
          </p>
          <Link
            to="/contact"
            className="mt-5 inline-flex rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
          >
            Contact us
          </Link>
        </div>
      </Section>
    </>
  );
}
