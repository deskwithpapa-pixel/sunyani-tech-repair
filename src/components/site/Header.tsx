import { Link, useNavigate } from "@tanstack/react-router";
import { BagMark } from "@/components/site/BagMark";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  ChevronDown,
  Heart,
  LifeBuoy,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  ShoppingCart,
  Store,
  Truck,
  User,
  X,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  Wrench,
  MapPinned,
  Sparkles,
  LayoutGrid,
} from "lucide-react";
import { BUSINESS, NAV_LINKS, SECONDARY_NAV, formatGHS, whatsappLink } from "@/lib/site";
import {
  effectivePrice,
  productImage,
  productsQuery,
  useCategoryOptions,
  wishlistQuery,
} from "@/lib/catalog";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export function AnnouncementBar() {
  return (
    <div className="hidden border-b border-border bg-surface md:block">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 text-xs text-muted-foreground sm:px-6 lg:px-8">
        <div className="flex items-center gap-5">
          <span className="flex items-center gap-1.5">
            <MapPin className="size-3.5 text-brand-green" />
            Delivering across Ghana
          </span>
          <a
            href={`tel:${BUSINESS.phoneTel}`}
            className="flex items-center gap-1.5 hover:text-foreground"
          >
            <Phone className="size-3.5 text-primary" />
            {BUSINESS.phone.local}
          </a>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 hover:text-foreground"
          >
            <MessageCircle className="size-3.5 text-brand-green" />
            {BUSINESS.phoneDisplay}
          </a>
        </div>
        <div className="flex items-center gap-5">
          <Link to="/track-order" className="flex items-center gap-1.5 hover:text-foreground">
            <Truck className="size-3.5" />
            Track Order
          </Link>
          <Link to="/contact" className="flex items-center gap-1.5 hover:text-foreground">
            <LifeBuoy className="size-3.5" />
            Help Center
          </Link>
          <Link to="/buy-sell" className="flex items-center gap-1.5 hover:text-foreground">
            <Store className="size-3.5" />
            Sell on iAura
          </Link>
        </div>
      </div>
    </div>
  );
}

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex shrink-0 items-center" aria-label="iAura home">
      <span className="leading-tight">
        <span
          className={`block font-display font-extrabold tracking-tight ${
            compact ? "text-base sm:text-lg" : "text-xl"
          }`}
        >
          <BagMark
            className={`mr-1 inline-block align-baseline ${
              compact ? "size-4 sm:size-[18px]" : "size-5"
            }`}
          />
          <span className="text-brand-green">i</span>Aura
        </span>
        {compact ? null : (
          <span className="block text-[10px] font-medium tracking-wide text-muted-foreground">
            {BUSINESS.tagline}
          </span>
        )}
      </span>
    </Link>
  );
}

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function SearchBar({ className = "" }: { className?: string }) {
  const navigate = useNavigate();
  const [term, setTerm] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(-1);
  const uid = useId().replace(/:/g, "");
  const searchId = `site-search-${uid}`;
  const listId = `site-suggest-${uid}`;
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const query = term.trim();
  const debounced = useDebounced(query, 250);
  const enabled = focused && debounced.length >= 2;
  const { data: suggestions = [], isFetching } = useQuery({
    ...productsQuery({ search: debounced, limit: 6 }),
    enabled,
  });
  const open = enabled && debounced === query && !isFetching;
  const showList = open && suggestions.length > 0;

  useEffect(() => {
    function outside(event: MouseEvent | TouchEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setFocused(false);
    }
    document.addEventListener("mousedown", outside);
    document.addEventListener("touchstart", outside);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("touchstart", outside);
    };
  }, []);

  function goToProduct(slug: string) {
    setFocused(false);
    setTerm("");
    navigate({ to: "/product/$slug", params: { slug } });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (showList && active >= 0 && suggestions[active]) {
      goToProduct(suggestions[active].slug);
      return;
    }
    setFocused(false);
    navigate({
      to: "/shop",
      search: {
        ...(query ? { q: query } : {}),
      },
    });
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setFocused(false);
      return;
    }
    if (!showList) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    }
  }

  return (
    <div ref={wrapRef} className={`relative w-full ${className}`}>
      <form
        role="search"
        onSubmit={onSubmit}
        className="relative flex h-9 w-full items-center overflow-hidden rounded-xl border border-input bg-background transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 md:h-11"
      >
        <label htmlFor={searchId} className="sr-only">
          Search products
        </label>
        <input
          id={searchId}
          type="search"
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            setActive(-1);
            setFocused(true);
          }}
          onFocus={() => setFocused(true)}
          onKeyDown={onKeyDown}
          placeholder="Search products..."
          autoComplete="off"
          enterKeyHint="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          className="h-full min-w-0 flex-1 bg-transparent pl-3 pr-10 text-sm outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
        />
        <button
          type="submit"
          aria-label="Search"
          className="absolute inset-y-0 right-0 grid w-10 place-items-center text-muted-foreground transition-colors hover:text-primary"
        >
          <Search className="size-4 md:size-5" />
        </button>
      </form>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-[70vh] max-md:fixed max-md:inset-x-2 max-md:top-14 max-md:mt-0 overflow-auto rounded-xl border border-border bg-background py-1 shadow-[var(--shadow-lift)]"
        >
          {suggestions.map((p, i) => (
            <li key={p.id} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => goToProduct(p.slug)}
                className={`flex w-full items-center gap-3 px-3 py-2 text-left ${i === active ? "bg-surface" : ""}`}
              >
                {productImage(p) ? (
                  <img
                    src={productImage(p) ?? undefined}
                    alt=""
                    loading="lazy"
                    className="size-10 shrink-0 rounded-lg bg-surface object-cover"
                  />
                ) : (
                  <span className="size-10 shrink-0 rounded-lg bg-surface" aria-hidden="true" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{p.name}</span>
                  {p.categories?.name ? (
                    <span className="block truncate text-xs text-muted-foreground">
                      {p.categories.name}
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 text-sm font-semibold text-brand-green">
                  {formatGHS(effectivePrice(p))}
                </span>
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => {
                setFocused(false);
                navigate({ to: "/shop", search: { q: query } });
              }}
              className="w-full border-t border-border px-3 py-2 text-left text-sm font-medium text-primary hover:bg-surface"
            >
              See all results for "{query}"
            </button>
          </li>
        </ul>
      ) : null}
    </div>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [cats, setCats] = useState(false);
  const { user, isAdmin, signOut } = useAuth();
  const { categories } = useCategoryOptions();
  const { count: cartCount, subtotal: cartSubtotal } = useCart();
  const { data: wishlistItems } = useQuery(wishlistQuery(user?.id ?? null));
  const navigate = useNavigate();
  const catsRef = useRef<HTMLDivElement | null>(null);

  const wishlistCount =
    wishlistItems?.filter((item) => item.products?.status === "active").length ?? 0;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (catsRef.current && !catsRef.current.contains(event.target as Node)) {
        setCats(false);
      }
    }
    if (cats) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [cats]);

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/" });
  };

  return (
    <header className="sticky top-0 z-50 bg-background shadow-sm">
      {/* Mobile App Bar - 56px */}
      <div className="flex h-14 items-center gap-2 px-2.5 md:hidden">
        <Logo compact />
        <div className="min-w-0 flex-1">
          <SearchBar />
        </div>
        <div className="flex shrink-0 items-center">
          <Link
            to="/cart"
            aria-label={`Basket, ${cartCount} items`}
            className="relative grid size-9 place-items-center rounded-lg text-foreground"
          >
            <ShoppingCart className="size-5" />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid min-w-4 h-4 place-items-center rounded-full bg-brand-green px-1 text-[9px] font-bold text-brand-green-foreground">
                {cartCount > 99 ? "99" : cartCount}
              </span>
            )}
          </Link>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Menu"
                className="grid size-9 place-items-center rounded-lg text-foreground"
              >
                <Menu className="size-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="flex w-[85vw] max-w-sm flex-col gap-0 p-0">
              <SheetHeader className="border-b border-border p-4">
                <SheetTitle className="text-left">
                  <Logo />
                </SheetTitle>
              </SheetHeader>
              <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto">
                {user ? (
                  <div className="border-b border-border p-3">
                    <p className="mb-2 px-2 text-xs font-semibold text-muted-foreground">
                      My Account
                    </p>
                    <Link
                      to="/dashboard"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm"
                    >
                      <LayoutGrid className="size-4" /> Dashboard
                    </Link>
                    <Link
                      to="/dashboard"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm"
                    >
                      <Package className="size-4" /> Orders
                    </Link>
                    <Link
                      to="/account"
                      search={{ tab: "pre-orders" }}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm"
                    >
                      <Sparkles className="size-4" /> Pre-Orders
                    </Link>
                    <Link
                      to="/wishlist"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm"
                    >
                      <Heart className="size-4" /> Wishlist
                    </Link>
                    <Link
                      to="/dashboard"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm"
                    >
                      <MapPinned className="size-4" /> Delivery Addresses
                    </Link>
                    <Link
                      to="/track-repair"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm"
                    >
                      <Wrench className="size-4" /> Trade-In & Repair Status
                    </Link>
                    <Link
                      to="/dashboard"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm"
                    >
                      <Settings className="size-4" /> Account Settings
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm"
                      >
                        <LayoutDashboard className="size-4" /> Admin
                      </Link>
                    )}
                    <button
                      onClick={() => {
                        setOpen(false);
                        handleSignOut();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm"
                    >
                      <LogOut className="size-4" /> Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="border-b border-border p-3">
                    <Link
                      to="/login"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold"
                    >
                      <User className="size-4" /> Sign in / Register
                    </Link>
                  </div>
                )}
                <div className="border-b border-border p-3">
                  <p className="mb-2 px-2 text-xs font-semibold text-muted-foreground">
                    Shop by category
                  </p>
                  {categories.map((c) => (
                    <Link
                      key={c.slug}
                      to="/category/$slug"
                      params={{ slug: c.slug }}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm"
                    >
                      <span aria-hidden>{c.emoji}</span>
                      {c.name}
                    </Link>
                  ))}
                </div>
                <div className="border-b border-border p-3">
                  <p className="mb-2 px-2 text-xs font-semibold text-muted-foreground">Requests</p>
                  <Link
                    to="/repairs"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm"
                  >
                    <Wrench className="size-4" /> Book a repair
                  </Link>
                  <Link
                    to="/trade-in"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm"
                  >
                    <Package className="size-4" /> Trade in your phone
                  </Link>
                  <Link
                    to="/buy-sell"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm"
                  >
                    <Store className="size-4" /> Sell your phone
                  </Link>
                </div>
                <div className="p-3">
                  <p className="mb-2 px-2 text-xs font-semibold text-muted-foreground">Menu</p>
                  {[...NAV_LINKS, ...SECONDARY_NAV].map((l) => (
                    <Link
                      key={l.label}
                      to={l.to}
                      {...(l.params ? { params: l.params } : {})}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between rounded-lg px-2 py-2 text-sm"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {l.premium ? (
                          <BadgeCheck className="size-3.5 text-amber-500" aria-hidden="true" />
                        ) : null}
                        {l.label}
                      </span>
                      {l.hot && l.to === "/pre-order" ? (
                        <span className="rounded-sm bg-destructive px-1 py-px text-[8px] font-bold uppercase text-destructive-foreground">
                          Hot
                        </span>
                      ) : null}
                    </Link>
                  ))}
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Desktop Header */}
      <div className="hidden md:block">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:gap-5 sm:px-6 lg:gap-6 lg:px-8">
          <Logo />

          <div className="min-w-0 flex-1">
            <SearchBar />
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-3 lg:gap-4">
            {user ? (
              <div className="relative hidden sm:block">
                <MyAccountDropdown user={user} isAdmin={isAdmin} signOut={handleSignOut} />
              </div>
            ) : (
              <Link to="/login" className="hidden items-center gap-2 text-left sm:flex">
                <User className="size-6 text-muted-foreground" />
                <span className="leading-tight">
                  <span className="block text-sm font-semibold">My Account</span>
                  <span className="block text-xs text-muted-foreground">Sign in / Register</span>
                </span>
              </Link>
            )}

            <Link
              to="/wishlist"
              className="hidden items-center gap-2 md:flex"
              aria-label="Wishlist"
            >
              <span className="relative">
                <Heart className="size-6 text-muted-foreground" />
                {wishlistCount > 0 ? (
                  <span className="absolute -right-2 -top-2 grid size-4 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {wishlistCount > 99 ? "99+" : wishlistCount}
                  </span>
                ) : null}
              </span>
              <span className="text-sm font-semibold">Wishlist</span>
            </Link>

            <Link
              to="/cart"
              className="flex items-center gap-2"
              aria-label={`Basket, ${cartCount} item${cartCount === 1 ? "" : "s"}, ${formatGHS(cartSubtotal)}`}
            >
              <span className="relative">
                <ShoppingCart className="size-6 text-muted-foreground" />
                {cartCount > 0 && (
                  <span className="absolute -right-2 -top-2 grid min-w-4 h-4 place-items-center rounded-full bg-brand-green px-1 text-[9px] font-bold text-brand-green-foreground">
                    {cartCount > 99 ? "99" : cartCount}
                  </span>
                )}
              </span>
              <span className="hidden leading-tight sm:block">
                <span className="block text-sm font-semibold">Basket</span>
                <span className="block text-xs font-bold text-brand-green">
                  {cartCount > 0 ? `${cartCount} · ` : ""}
                  {formatGHS(cartSubtotal)}
                </span>
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Purple main navigation */}
      <div className="hidden bg-primary text-primary-foreground lg:block">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
          <div ref={catsRef} className="relative py-2">
            <button
              type="button"
              onClick={() => setCats((v) => !v)}
              aria-expanded={cats}
              className="flex w-64 items-center justify-between gap-3 rounded-xl bg-brand-green px-4 py-2.5 text-sm font-semibold text-brand-green-foreground"
            >
              <span className="flex items-center gap-2">
                <Menu className="size-4" />
                All Categories
              </span>
              <ChevronDown className={`size-4 transition-transform ${cats ? "rotate-180" : ""}`} />
            </button>
            {cats ? (
              <ul className="absolute left-0 top-full z-50 max-h-[70vh] w-64 overflow-y-auto rounded-xl border border-border bg-background py-1 text-foreground shadow-lift">
                <li>
                  <Link
                    to="/originals"
                    onClick={() => setCats(false)}
                    className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm transition-colors hover:bg-surface"
                  >
                    <span className="flex items-center gap-2">
                      <BadgeCheck className="size-4 text-amber-500" aria-hidden="true" />
                      Originals
                    </span>
                    <span className="rounded-sm bg-amber-300 px-1 py-px text-[8px] font-bold uppercase leading-tight text-amber-950">
                      Gold
                    </span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/pre-order"
                    onClick={() => setCats(false)}
                    className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm transition-colors hover:bg-surface"
                  >
                    <span className="flex items-center gap-2">
                      <span aria-hidden>🌍</span>
                      Pre-Orders
                    </span>
                    <span className="rounded-sm bg-destructive px-1 py-px text-[8px] font-bold uppercase leading-tight text-destructive-foreground">
                      Exclusive
                    </span>
                  </Link>
                </li>
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link
                      to="/category/$slug"
                      params={{ slug: c.slug }}
                      onClick={() => setCats(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm transition-colors hover:bg-surface"
                    >
                      <span aria-hidden>{c.emoji}</span>
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <nav aria-label="Main" className="flex flex-1 items-center gap-6">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.label}
                to={l.to}
                {...(l.params ? { params: l.params } : {})}
                activeOptions={{ exact: true }}
                activeProps={{ className: "text-brand-green" }}
                className="relative inline-flex items-center gap-1.5 py-4 text-sm font-semibold transition-colors hover:text-brand-green"
              >
                {l.premium ? (
                  <BadgeCheck className="size-3.5 text-amber-300" aria-hidden="true" />
                ) : null}
                {l.label}
                {l.hot ? (
                  <span className="absolute -top-0.5 left-full ml-0.5 rounded-sm bg-destructive px-1 py-px text-[8px] font-bold uppercase leading-tight text-destructive-foreground">
                    {l.to === "/pre-order" ? "Exclusive" : "Hot"}
                  </span>
                ) : null}
              </Link>
            ))}
          </nav>

          <a
            href={`tel:${BUSINESS.phoneTel}`}
            className="my-2 inline-flex items-center gap-2 rounded-xl bg-brand-green px-4 py-2.5 text-sm font-bold text-brand-green-foreground transition-opacity hover:opacity-90"
          >
            <Phone className="size-4" />
            {BUSINESS.phone.local}
          </a>
        </div>
      </div>
    </header>
  );
}

function MyAccountDropdown({
  user,
  isAdmin,
  signOut,
}: {
  user: { email?: string | null; phone?: string | null };
  isAdmin: boolean;
  signOut: () => Promise<void> | void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  const handleSignOut = async () => {
    setOpen(false);
    await signOut();
    navigate({ to: "/" });
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 text-left"
        aria-expanded={open}
      >
        <User className="size-6 text-muted-foreground" />
        <span className="leading-tight">
          <span className="block max-w-[150px] truncate text-sm font-semibold">{user.email || user.phone || "My account"}</span>
          <span className="block text-xs text-muted-foreground">My Account</span>
        </span>
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <div className="absolute right-0 top-full mt-2 w-72 rounded-xl border border-border bg-background p-2 shadow-lift">
          <div className="px-2 py-1.5">
            <p className="truncate text-sm font-semibold">{user.email || user.phone || "My account"}</p>
            <p className="text-xs text-muted-foreground">iAura Customer</p>
          </div>
          <div className="my-1 h-px bg-border" />
          <Link
            to="/dashboard"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface"
          >
            <LayoutGrid className="size-4" /> Dashboard Overview
          </Link>
          <Link
            to="/dashboard"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface"
          >
            <Package className="size-4" /> Order History & Live Tracking
          </Link>
          <Link
            to="/account"
            search={{ tab: "pre-orders" }}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface"
          >
            <Sparkles className="size-4" /> Global Pre-Orders Tracker
          </Link>
          <Link
            to="/wishlist"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface"
          >
            <Heart className="size-4" /> Saved Wishlist
          </Link>
          <Link
            to="/dashboard"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface"
          >
            <MapPinned className="size-4" /> Delivery Addresses
          </Link>
          <Link
            to="/track-repair"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface"
          >
            <Wrench className="size-4" /> Trade-In & Repair Status
          </Link>
          <Link
            to="/dashboard"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface"
          >
            <Settings className="size-4" /> Account Settings
          </Link>
          {isAdmin && (
            <>
              <div className="my-1 h-px bg-border" />
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface"
              >
                <LayoutDashboard className="size-4" /> Admin Dashboard
              </Link>
            </>
          )}
          <div className="my-1 h-px bg-border" />
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-surface"
          >
            <LogOut className="size-4" /> Logout / Sign Out
          </button>
        </div>
      ) : null}
    </div>
  );
}
