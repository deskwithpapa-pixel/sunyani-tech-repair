import { createFileRoute, Link } from "@tanstack/react-router";
import { Container, Section, PlaceholderNote } from "@/components/site/Section";
import { BLOG_POSTS } from "@/lib/site";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "Blog — Phone Care Guides | iAURA Mobile Sunyani" },
      {
        name: "description",
        content:
          "Practical guides on phone care, repairs and accessories from iAURA Mobile in Sunyani, Ghana.",
      },
      { property: "og:title", content: "iAURA Mobile Blog" },
      { property: "og:description", content: "Phone care and repair guides from iAURA Mobile, Sunyani." },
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
            <Link to="/" className="hover:text-foreground">Home</Link> <span aria-hidden="true">/</span> Blog
          </nav>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Blog</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Practical guides on getting more life out of your phone, choosing accessories and
            knowing when a repair is worth it.
          </p>
        </Container>
      </div>

      <Section>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BLOG_POSTS.map((p) => (
            <article key={p.slug} className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">{p.category}</span>
              <h2 className="mt-3 text-base font-semibold leading-snug">{p.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.excerpt}</p>
              <p className="mt-4 text-xs text-muted-foreground">{p.date}</p>
            </article>
          ))}
        </div>
        <div className="mt-8">
          <PlaceholderNote>
            Article titles above are planned topics. Full articles and individual article pages are
            published once the content is written.
          </PlaceholderNote>
        </div>
      </Section>
    </>
  );
}
