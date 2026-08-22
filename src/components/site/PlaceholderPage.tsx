import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Container } from "./Section";

export function PlaceholderPage({
  eyebrow,
  title,
  description,
  bullets,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  bullets?: string[];
  children?: ReactNode;
}) {
  return (
    <div className="py-16 sm:py-24">
      <Container className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-wider text-accent-foreground">
          {eyebrow}
        </span>
        <h1 className="mt-4 text-3xl font-bold text-balance sm:text-4xl">{title}</h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">{description}</p>

        {bullets?.length ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Planned for this page
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {bullets.map((b) => (
                <li key={b} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-green" aria-hidden="true" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {children}

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            to="/repairs"
            className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Book a Repair
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center justify-center rounded-xl border border-border px-5 py-3 text-sm font-semibold transition-colors hover:bg-surface"
          >
            Browse the Shop
          </Link>
        </div>
      </Container>
    </div>
  );
}
