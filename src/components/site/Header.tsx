import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Heart, Menu, MessageCircle, Search, ShoppingCart, User, X } from "lucide-react";
import { BUSINESS, NAV_LINKS, whatsappLink } from "@/lib/site";

export function AnnouncementBar() {
  return (
    <div className="brand-gradient text-primary-foreground">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-4 py-2 text-center text-[11px] font-medium sm:text-xs">
        <span className="hidden sm:inline">📍 {BUSINESS.address}</span>
        <span className="hidden sm:inline opacity-50">·</span>
        <span>
          Walk in or call{" "}
          <a href={`tel:${BUSINESS.phoneTel}`} className="font-bold underline underline-offset-2">
            {BUSINESS.phoneDisplay}
          </a>
        </span>
      </div>
    </div>
  );
}

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="iAURA Mobile home">
      <span className="brand-gradient grid size-9 place-items-center rounded-xl font-display text-base font-extrabold text-primary-foreground">
        i
      </span>
      <span className="font-display text-lg font-extrabold tracking-tight">
        iAURA<span className="text-brand-green">.</span>
      </span>
    </Link>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Logo />
          <nav aria-label="Main" className="hidden items-center gap-6 lg:flex">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                activeProps={{ className: "text-primary" }}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Search"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((v) => !v)}
            className="grid size-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
          >
            <Search className="size-5" />
          </button>
          <Link
            to="/login"
            aria-label="Account"
            className="hidden size-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-surface hover:text-foreground sm:grid"
          >
            <User className="size-5" />
          </Link>
          <Link
            to="/dashboard"
            aria-label="Wishlist"
            className="hidden size-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-surface hover:text-foreground sm:grid"
          >
            <Heart className="size-5" />
          </Link>
          <Link
            to="/cart"
            aria-label="Cart"
            className="grid size-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
          >
            <ShoppingCart className="size-5" />
          </Link>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noreferrer"
            className="ml-1 hidden items-center gap-2 rounded-xl bg-brand-green px-4 py-2.5 text-sm font-semibold text-brand-green-foreground transition-opacity hover:opacity-90 md:inline-flex"
          >
            <MessageCircle className="size-4" />
            WhatsApp
          </a>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="grid size-10 place-items-center rounded-xl text-foreground lg:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {searchOpen ? (
        <div className="border-t border-border bg-background px-4 py-3 sm:px-6 lg:px-8">
          <form
            className="mx-auto flex max-w-6xl gap-2"
            onSubmit={(e) => e.preventDefault()}
            role="search"
          >
            <label htmlFor="site-search" className="sr-only">
              Search products and services
            </label>
            <input
              id="site-search"
              type="search"
              placeholder="Search phones, accessories, repairs…"
              className="h-11 flex-1 rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <button
              type="submit"
              className="rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              Search
            </button>
          </form>
          <p className="mx-auto mt-2 max-w-6xl text-xs text-muted-foreground">
            Search results connect once the product catalog is live in the database.
          </p>
        </div>
      ) : null}

      {open ? (
        <div className="border-t border-border bg-background lg:hidden">
          <nav aria-label="Mobile" className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3 sm:px-6">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                activeProps={{ className: "bg-surface text-primary" }}
                className="rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-surface"
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="rounded-xl border border-border px-3 py-2.5 text-center text-sm font-semibold"
              >
                Sign in
              </Link>
              <a
                href={whatsappLink()}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-brand-green px-3 py-2.5 text-center text-sm font-semibold text-brand-green-foreground"
              >
                WhatsApp
              </a>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
