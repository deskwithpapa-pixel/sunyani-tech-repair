import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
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
  ClipboardList,
  MapPinned,
  Sparkles,
  LayoutGrid,
  Home,
  Grid,
} from "lucide-react";
import { BUSINESS, NAV_LINKS, SECONDARY_NAV, formatGHS, whatsappLink } from "@/lib/site";
import { useCategoryOptions, wishlistQuery } from "@/lib/catalog";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function AnnouncementBar() {
  return (
    <div className="hidden border-b border-border bg-surface md:block">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 text-xs text-muted-foreground sm:px-6 lg:px-8">
        <div className="flex items-center gap-5">
          <span className="flex items-center gap-1.5">
            <MapPin className="size-3.5 text-brand-green" />
            {BUSINESS.address}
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
            Sell on iAURA
          </Link>
        </div>
      </div>
    </div>
  );
}

function Logo() {
  return (
    <Link to="/" className="flex items-center" aria-label="iAURA Mobile home">
      <span className="leading-tight">
        <span className="block font-display text-xl font-extrabold tracking-tight">
          <span className="text-brand-green">i</span>AURA{" "}
          <span className="rounded-md bg-brand-green px-1.5 text-brand-green-foreground">
            MOBILE
          </span>
        </span>
        <span className="block text-[10px] font-medium tracking-wide text-muted-foreground">
          {BUSINESS.tagline}
        </span>
      </span>
    </Link>
  );
}

function SearchBar({
  className = "",
  categories,
}: {
  className?: string;
  categories: { slug: string; name: string }[];
}) {
  const navigate = useNavigate();
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("all");
  const uid = useId().replace(/:/g, "");
  const searchId = `site-search-${uid}`;
  const categoryId = `search-cat-${uid}`;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = term.trim();
    navigate({
      to: "/shop",
      search: {
        ...(query ? { q: query } : {}),
        ...(category !== "all" ? { category } : {}),
      },
    });
  }

  return (
    <form
      role="search"
      onSubmit={onSubmit}
      className={`flex h-12 w-full items-stretch overflow-hidden rounded-xl border border-input bg-background ${className}`}
    >
      <label htmlFor={searchId} className="sr-only">
        Search products, brands and categories
      </label>
      <input
        id={searchId}
        type="search"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder="Search products, brands and categories..."
        className="min-w-0 flex-1 px-4 text-sm outline-none"
      />
      <label htmlFor={categoryId} className="sr-only">
        Category
      </label>
      <select
        id={categoryId}
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className="hidden border-l border-input bg-background px-3 text-sm text-muted-foreground outline-none sm:block"
      >
        <option value="all">All Categories</option>
        {categories.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>
      <button
        type="submit"
        aria-label="Search"
        className="grid w-14 place-items-center bg-brand-green text-brand-green-foreground transition-opacity hover:opacity-90"
      >
        <Search className="size-5" />
      </button>
    </form>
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
      <div className="flex h-14 items-center justify-between gap-2 px-3 md:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          <Link
            to="/shop"
            aria-label="Search"
            className="grid size-9 place-items-center rounded-lg text-foreground"
          >
            <Search className="size-5" />
          </Link>
          <Link
            to="/cart"
            aria-label={`Cart, ${cartCount} items`}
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
            <SheetContent side="left" className="w-[85vw] max-w-sm p-0">
              <SheetHeader className="border-b border-border p-4">
                <SheetTitle className="text-left">
                  <Logo />
                </SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col overflow-y-auto">
                {user ? (
                  <div className="border-b border-border p-3">
                    <p className="mb-2 px-2 text-xs font-semibold text-muted-foreground">My Account</p>
                    <Link to="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm">
                      <LayoutGrid className="size-4" /> Dashboard
                    </Link>
                    <Link to="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm">
                      <Package className="size-4" /> Orders
                    </Link>
                    <Link to="/account" search={{ tab: "pre-orders" }} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm">
                      <Sparkles className="size-4" /> Pre-Orders
                    </Link>
                    <Link to="/wishlist" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm">
                      <Heart className="size-4" /> Wishlist
                    </Link>
                    {isAdmin && (
                      <Link to="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm">
                        <LayoutDashboard className="size-4" /> Admin
                      </Link>
                    )}
                    <button onClick={() => { setOpen(false); handleSignOut(); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm">
                      <LogOut className="size-4" /> Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="border-b border-border p-3">
                    <Link to="/login" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold">
                      <User className="size-4" /> Sign in / Register
                    </Link>
                  </div>
                )}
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
                      {l.hot && l.label === "Pre-Orders" ? (
                        <span className="rounded-sm bg-destructive px-1 py-px text-[8px] font-bold uppercase text-destructive-foreground">Hot</span>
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
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3 sm:px-6 lg:px-8">
          <Logo />

          <div className="hidden flex-1 lg:block">
            <SearchBar categories={categories} />
          </div>

          <div className="flex items-center gap-1 sm:gap-4">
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

            <Link to="/wishlist" className="hidden items-center gap-2 md:flex" aria-label="Wishlist">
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
              aria-label={`Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}, ${formatGHS(cartSubtotal)}`}
            >
              <ShoppingCart className="size-6 text-muted-foreground" />
              <span className="hidden leading-tight sm:block">
                <span className="block text-sm font-semibold">Cart</span>
                <span className="block text-xs font-bold text-brand-green">
                  {cartCount > 0 ? `${cartCount} · ` : ""}
                  {formatGHS(cartSubtotal)}
                </span>
              </span>
            </Link>
          </div>
        </div>

        <div className="px-4 pb-3 sm:px-6 lg:hidden">
          <SearchBar categories={categories} />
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
                    {l.label === "Pre-Orders" ? "Exclusive" : "Hot"}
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

      {open ? (
        <div className="border-t border-border bg-background lg:hidden">
          <nav
            aria-label="Mobile"
            className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 sm:px-6"
          >
            {user ? (
              <div className="mb-2 rounded-xl border border-border p-2">
                <p className="px-2 py-1 text-xs text-muted-foreground">My Account</p>
                <Link to="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
                  <LayoutGrid className="size-4" /> Dashboard Overview
                </Link>
                <Link to="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
                  <Package className="size-4" /> Order History & Live Tracking
                </Link>
                <Link to="/account" search={{ tab: "pre-orders" }} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
                  <Sparkles className="size-4" /> Global Pre-Orders Tracker
                </Link>
                <Link to="/wishlist" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
                  <Heart className="size-4" /> Saved Wishlist
                </Link>
                <Link to="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
                  <MapPinned className="size-4" /> Delivery Addresses
                </Link>
                <Link to="/track-repair" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
                  <Wrench className="size-4" /> Trade-In & Repair Status
                </Link>
                <Link to="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
                  <Settings className="size-4" /> Account Settings
                </Link>
                {isAdmin && (
                  <Link to="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
                    <LayoutDashboard className="size-4" /> Admin Dashboard
                  </Link>
                )}
                <button onClick={() => { setOpen(false); handleSignOut(); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-surface">
                  <LogOut className="size-4" /> Logout / Sign Out
                </button>
              </div>
            ) : null}
            {[...NAV_LINKS, ...SECONDARY_NAV].map((l) => (
              <Link
                key={l.label}
                to={l.to}
                {...(l.params ? { params: l.params } : {})}
                onClick={() => setOpen(false)}
                activeOptions={{ exact: true }}
                activeProps={{ className: "bg-surface text-primary" }}
                className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-surface"
              >
                <span className="inline-flex items-center gap-1.5">
                  {l.premium ? (
                    <BadgeCheck className="size-3.5 text-amber-500" aria-hidden="true" />
                  ) : null}
                  {l.label}
                </span>
                {l.hot && l.label === "Pre-Orders" ? (
                  <span className="rounded-sm bg-destructive px-1 py-px text-[8px] font-bold uppercase leading-tight text-destructive-foreground">
                    Exclusive
                  </span>
                ) : null}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              {!user && (
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-border px-3 py-2.5 text-center text-sm font-semibold"
                >
                  Sign in
                </Link>
              )}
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

function MyAccountDropdown({
  user,
  isAdmin,
  signOut,
}: {
  user: any;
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
          <span className="block max-w-[150px] truncate text-sm font-semibold">{user.email}</span>
          <span className="block text-xs text-muted-foreground">My Account</span>
        </span>
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <div className="absolute right-0 top-full mt-2 w-72 rounded-xl border border-border bg-background p-2 shadow-lift">
          <div className="px-2 py-1.5">
            <p className="truncate text-sm font-semibold">{user.email}</p>
            <p className="text-xs text-muted-foreground">iAURA Mobile Customer</p>
          </div>
          <div className="my-1 h-px bg-border" />
          <Link to="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
            <LayoutGrid className="size-4" /> Dashboard Overview
          </Link>
          <Link to="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
            <Package className="size-4" /> Order History & Live Tracking
          </Link>
          <Link to="/account" search={{ tab: "pre-orders" }} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
            <Sparkles className="size-4" /> Global Pre-Orders Tracker
          </Link>
          <Link to="/wishlist" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
            <Heart className="size-4" /> Saved Wishlist
          </Link>
          <Link to="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
            <MapPinned className="size-4" /> Delivery Addresses
          </Link>
          <Link to="/track-repair" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
            <Wrench className="size-4" /> Trade-In & Repair Status
          </Link>
          <Link to="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
            <Settings className="size-4" /> Account Settings
          </Link>
          {isAdmin && (
            <>
              <div className="my-1 h-px bg-border" />
              <Link to="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface">
                <LayoutDashboard className="size-4" /> Admin Dashboard
              </Link>
            </>
          )}
          <div className="my-1 h-px bg-border" />
          <button onClick={handleSignOut} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-surface">
            <LogOut className="size-4" /> Logout / Sign Out
          </button>
        </div>
      ) : null}
    </div>
  );
}
