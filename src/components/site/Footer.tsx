import { Link, useRouterState } from "@tanstack/react-router";
import { BagMark } from "@/components/site/BagMark";
import { MapPin, Phone, MessageCircle } from "lucide-react";
import { BUSINESS, NAV_LINKS, whatsappLink } from "@/lib/site";
import { useCategoryOptions } from "@/lib/catalog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export function Footer() {
  const { categories } = useCategoryOptions();
  const onAdmin = useRouterState({ select: (st) => st.location.pathname.startsWith("/admin") });

  return (
    <>
      <footer className="border-t border-border bg-surface pb-16 md:pb-0">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          {/* Mobile - Accordion */}
          <div className="md:hidden">
            <div className="mb-6">
              <div className="flex items-center">
                <span className="font-display text-lg font-extrabold tracking-tight">
                  <BagMark className="mr-1 inline-block size-5 align-baseline" />
                  <span className="text-brand-green">i</span>Aura
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {BUSINESS.tagline}
              </p>
              <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  Online shop, delivering across Ghana
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="size-3.5 shrink-0 text-primary" />
                  <a href={`tel:${BUSINESS.phoneTel}`} className="hover:text-foreground">
                    {BUSINESS.phoneDisplay}
                  </a>
                </p>
              </div>
            </div>

            <Accordion type="multiple" className="w-full">
              <AccordionItem value="shop">
                <AccordionTrigger className="text-sm font-semibold">Shop</AccordionTrigger>
                <AccordionContent>
                  <ul className="space-y-2 text-sm">
                    {categories.slice(0, 8).map((c) => (
                      <li key={c.slug}>
                        <Link
                          to="/category/$slug"
                          params={{ slug: c.slug }}
                          className="text-muted-foreground"
                        >
                          {c.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="help">
                <AccordionTrigger className="text-sm font-semibold">Help</AccordionTrigger>
                <AccordionContent>
                  <ul className="space-y-2 text-sm">
                    <li>
                      <Link to="/track-order" className="text-muted-foreground">
                        Track an order
                      </Link>
                    </li>
                    <li>
                      <Link to="/track-repair" className="text-muted-foreground">
                        Track a repair
                      </Link>
                    </li>
                    <li>
                      <Link to="/login" className="text-muted-foreground">
                        Sign in
                      </Link>
                    </li>
                    <li>
                      <Link to="/register" className="text-muted-foreground">
                        Create account
                      </Link>
                    </li>
                  </ul>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="policies">
                <AccordionTrigger className="text-sm font-semibold">Policies</AccordionTrigger>
                <AccordionContent>
                  <ul className="space-y-2 text-sm">
                    <li>
                      <Link to="/privacy" className="text-muted-foreground">
                        Privacy Policy
                      </Link>
                    </li>
                    <li>
                      <Link to="/terms" className="text-muted-foreground">
                        Terms &amp; Conditions
                      </Link>
                    </li>
                  </ul>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="about">
                <AccordionTrigger className="text-sm font-semibold">
                  About &amp; Contact
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="space-y-2 text-sm">
                    <li>
                      <Link to="/about" className="text-muted-foreground">
                        About us
                      </Link>
                    </li>
                    <li>
                      <Link to="/contact" className="text-muted-foreground">
                        Contact us
                      </Link>
                    </li>
                  </ul>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Online shop, delivering across {BUSINESS.country}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Support hours: {BUSINESS.supportHours}
                  </p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>

          {/* Desktop */}
          <div className="hidden gap-10 md:grid sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="flex items-center">
                <span className="font-display text-lg font-extrabold tracking-tight">
                  <BagMark className="mr-1 inline-block size-5 align-baseline" />
                  <span className="text-brand-green">i</span>Aura
                </span>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                {BUSINESS.tagline} Everything life needs,
                delivered across {BUSINESS.country}.
              </p>
              <p className="mt-2 text-sm font-semibold text-foreground">Live well. Shop iAura.</p>
              <div className="mt-4 space-y-2 text-sm text-muted-foreground">
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                  Online shop, delivering across Ghana
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="size-4 shrink-0 text-primary" />
                  <a href={`tel:${BUSINESS.phoneTel}`} className="hover:text-foreground">
                    {BUSINESS.phoneDisplay}
                  </a>
                </p>
              </div>
              <p className="mt-4 flex gap-4 text-sm">
                <Link
                  to="/about"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  About us
                </Link>
                <Link
                  to="/contact"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Contact us
                </Link>
              </p>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Support hours: {BUSINESS.supportHours}
              </p>
            </div>

            <nav aria-label="Explore">
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Explore
              </p>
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
                <li>
                  <Link
                    to="/services"
                    search={{ tab: "trade-in" }}
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Trade-In
                  </Link>
                </li>
                <li>
                  <Link
                    to="/buy-sell"
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Buy &amp; Sell
                  </Link>
                </li>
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
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Help</p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link
                    to="/track-order"
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Track an order
                  </Link>
                </li>
                <li>
                  <Link
                    to="/track-repair"
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Track a repair
                  </Link>
                </li>
                <li>
                  <Link
                    to="/login"
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link
                    to="/register"
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Create account
                  </Link>
                </li>
              </ul>
              <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-foreground">
                Policies
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link
                    to="/privacy"
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Terms &amp; Conditions
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground md:mt-12 md:pt-6 sm:flex-row">
            <p>
              © {new Date().getFullYear()} {BUSINESS.name}. All rights reserved.
            </p>
            <p>
              Online · {BUSINESS.country}
            </p>
          </div>
        </div>
      </footer>

      {/* Mobile fixed bottom contact bar (hidden in the admin, which has its own tab bar) */}
      <div className={`fixed bottom-0 left-0 right-0 z-50 grid grid-cols-2 border-t border-border bg-background md:hidden ${onAdmin ? "hidden" : ""}`}>
        <a
          href={whatsappLink()}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-brand-green"
        >
          <MessageCircle className="size-4" />
          WhatsApp
        </a>
        <a
          href={`tel:${BUSINESS.phoneTel}`}
          className="flex items-center justify-center gap-2 border-l border-border py-2.5 text-sm font-semibold"
        >
          <Phone className="size-4" />
          Call
        </a>
      </div>
    </>
  );
}
