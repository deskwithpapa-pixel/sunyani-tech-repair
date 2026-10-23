import { Link } from "@tanstack/react-router";
import { MapPin, Phone } from "lucide-react";
import { BUSINESS, NAV_LINKS } from "@/lib/site";
import { useCategoryOptions } from "@/lib/catalog";

export function Footer() {
  const { categories } = useCategoryOptions();

  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="brand-gradient grid size-9 place-items-center rounded-xl font-display text-base font-extrabold text-primary-foreground">
                i
              </span>
              <span className="font-display text-lg font-extrabold tracking-tight">
                iAURA<span className="text-brand-green">.</span>
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {BUSINESS.tagline} Professional mobile repairs, accessories and devices in{" "}
              {BUSINESS.city}, {BUSINESS.country}.
            </p>
            <div className="mt-4 space-y-2 text-sm text-muted-foreground">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                {BUSINESS.address}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="size-4 shrink-0 text-primary" />
                <a href={`tel:${BUSINESS.phoneTel}`} className="hover:text-foreground">
                  {BUSINESS.phoneDisplay}
                </a>
              </p>
            </div>
          </div>

          <nav aria-label="Explore">
            <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Explore</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {NAV_LINKS.map((l) => (
                <li key={l.label}>
                  <Link
                    to={l.to}
                    {...(l.params ? { params: l.params } : {})}
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Shop</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.slice(0, 6).map((c) => (
                <li key={c.slug}>
                  <Link
                    to="/category/$slug"
                    params={{ slug: c.slug }}
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Account & Support</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/login" className="text-muted-foreground transition-colors hover:text-foreground">Sign in</Link></li>
              <li><Link to="/register" className="text-muted-foreground transition-colors hover:text-foreground">Create account</Link></li>
              <li><Link to="/track-repair" className="text-muted-foreground transition-colors hover:text-foreground">Track a repair</Link></li>
              <li><Link to="/track-order" className="text-muted-foreground transition-colors hover:text-foreground">Track an order</Link></li>
              <li><Link to="/contact" className="text-muted-foreground transition-colors hover:text-foreground">Contact us</Link></li>
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Opening hours: {BUSINESS.hours}
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} {BUSINESS.name}. All rights reserved.</p>
          <p>{BUSINESS.city} · {BUSINESS.region} · {BUSINESS.country}</p>
        </div>
      </div>
    </footer>
  );
}
