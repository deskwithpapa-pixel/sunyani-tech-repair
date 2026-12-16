import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

import { Container, Section } from "@/components/site/Section";

type LegalPageProps = {
  title: string;
  description: string;
  lastUpdated: string;
  version: string;
  sections: Array<{ id: string; title: string }>;
  otherPage: { to: "/privacy" | "/terms"; label: string };
  children: ReactNode;
};

export function LegalPage({
  title,
  description,
  lastUpdated,
  version,
  sections,
  otherPage,
  children,
}: LegalPageProps) {
  return (
    <>
      <div className="border-b border-border bg-surface">
        <Container className="py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground">
              Home
            </Link>{" "}
            <span aria-hidden="true">/</span> {title}
          </nav>

          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">Legal</p>
              <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{title}</h1>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {description}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <p className="w-fit rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-muted-foreground">
                Version {version}
              </p>
              <p className="w-fit rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-muted-foreground">
                Last updated: {lastUpdated}
              </p>
            </div>
          </div>

          {import.meta.env.DEV && (
            <p className="mt-6 rounded-2xl border border-dashed border-amber-300/70 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950">
              <span className="font-semibold">Draft for business and legal review.</span> This page
              describes the current iAURA website and its verified integrations. Items marked
              <span className="font-semibold"> “Business confirmation required”</span> must be
              verified before publication. This page is not legal advice and does not certify legal
              compliance.
            </p>
          )}
        </Container>
      </div>

      <Section className="pt-10 sm:pt-12">
        <div className="grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="h-fit lg:sticky lg:top-24">
            <nav
              aria-label="On this page"
              className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)]"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                On this page
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-5 border-t border-border pt-4">
                <Link
                  to={otherPage.to}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  {otherPage.label}
                </Link>
              </div>
            </nav>
          </aside>

          <div className="space-y-5">{children}</div>
        </div>
      </Section>
    </>
  );
}

export function LegalSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8"
    >
      <h2 className="font-display text-xl font-bold sm:text-2xl">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground [&_a]:font-semibold [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_h3]:mt-4 [&_h3]:font-semibold [&_h3]:text-foreground [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

export function ConfirmationNote({ children }: { children: ReactNode }) {
  // Owner reminder: visible while developing on localhost, hidden on the live site.
  if (!import.meta.env.DEV) return null;
  return (
    <p className="rounded-xl border border-dashed border-amber-300/70 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950">
      <span className="font-semibold">Business confirmation required:</span> {children}
    </p>
  );
}
