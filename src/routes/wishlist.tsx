import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, AlertCircle, Heart, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { ProductImage } from "@/components/site/ProductImage";
import { Container } from "@/components/site/Section";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import {
  discountPercent,
  effectivePrice,
  getOriginalPrice,
  productImage,
  wishlistQuery,
} from "@/lib/catalog";
import { formatGHS } from "@/lib/site";

export const Route = createFileRoute("/wishlist")({
  head: () => ({
    meta: [
      { title: "My Wishlist | iAURA Mobile Sunyani" },
      {
        name: "description",
        content:
          "Save phones, accessories and repair parts you love at iAURA Mobile Sunyani and add them to your cart any time.",
      },
      { property: "og:title", content: "My Wishlist | iAURA Mobile" },
      {
        property: "og:description",
        content: "Everything you have saved at iAURA Mobile, ready to add to your cart.",
      },
    ],
  }),
  component: WishlistPage,
});

function WishlistPage() {
  const { user } = useAuth();
  const cart = useCart();
  const queryClient = useQueryClient();
  const { data: items, isPending, isError, isFetching, refetch } = useQuery(
    wishlistQuery(user?.id ?? null),
  );

  const removeItem = useMutation({
    mutationFn: async (productId: string) => {
      if (!user) throw new Error("not-signed-in");
      const { error } = await supabase
        .from("wishlist_items")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", productId);
      if (error) throw error;
    },
    onSuccess: (_result, productId) => {
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      const name = items?.find((i) => i.product_id === productId)?.products?.name;
      toast.success(name ? `${name} removed from your wishlist` : "Removed from your wishlist");
    },
    onError: (error: Error) => {
      if (error.message === "not-signed-in") toast.error("Sign in to manage your wishlist");
      else toast.error("Could not update your wishlist");
    },
  });

  const saved = (items ?? []).filter((i) => i.products?.status === "active");
  const outOfStockCount = saved.filter((i) => (i.products?.stock_quantity ?? 0) <= 0).length;
  const available = saved.filter((i) => (i.products?.stock_quantity ?? 0) > 0);
  const unavailableCount = (items?.length ?? 0) - saved.length;
  const total = available.reduce((sum, i) => sum + effectivePrice(i.products!), 0);

  const addAllToCart = () => {
    let added = 0;
    for (const item of available) {
      const p = item.products!;
      const inCart = cart.items.find((cartItem) => cartItem.productId === p.id);
      if ((inCart?.quantity ?? 0) >= p.stock_quantity) continue;
      const result = cart.add(
        {
          productId: p.id,
          slug: p.slug,
          name: p.name,
          price: effectivePrice(p),
          originalPrice: getOriginalPrice(p),
          image: productImage(p),
          stock: p.stock_quantity,
        },
        1,
        { quiet: true },
      );
      if (result.added > 0) added += 1;
    }

    if (added === 0) {
      toast.info("No items were added to your cart", {
        description:
          available.length === 0
            ? "Every saved item is currently out of stock."
            : "The available items are already in your cart at the maximum quantity.",
      });
      return;
    }

    const skipped = saved.length - added;
    toast.success(`${added} item${added === 1 ? "" : "s"} added to your cart`, {
      description:
        skipped > 0
          ? `${skipped} item${skipped === 1 ? " was" : "s were"} skipped because of stock or cart limits.`
          : undefined,
    });
  };

  if (!user) {
    return (
      <div className="py-10 sm:py-14">
        <Container>
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
          >
            <Link to="/" className="hover:text-foreground">
              Home
            </Link>
            <ChevronRight className="size-3" aria-hidden="true" />
            <span className="text-foreground">Wishlist</span>
          </nav>

          <div className="mt-10 flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border bg-surface px-6 py-16 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-brand-green/15 text-brand-green">
              <Heart className="size-7" aria-hidden="true" />
            </span>
            <h1 className="font-display text-2xl font-extrabold">Sign in to see your wishlist</h1>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Your wishlist is saved to your account, so the phones, cases and accessories you love
              are waiting for you on any device.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link
                to="/login"
                className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Sign in
              </Link>
              <Link
                to="/shop"
                className="rounded-xl border border-border bg-background px-6 py-3 text-sm font-semibold transition-colors hover:bg-surface"
              >
                Continue shopping
              </Link>
            </div>
          </div>
        </Container>
      </div>
    );
  }

  return (
    <div className="py-10 sm:py-14">
      <Container>
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
        >
          <Link to="/" className="hover:text-foreground">
            Home
          </Link>
          <ChevronRight className="size-3" aria-hidden="true" />
          <span className="text-foreground">Wishlist</span>
        </nav>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-extrabold sm:text-4xl">My Wishlist</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {saved.length > 0
                ? `${saved.length} item${saved.length === 1 ? "" : "s"} saved. Add them to your cart or collect them in store in Sunyani.`
                : "Nothing saved yet — tap the heart on any product to keep it here."}
            </p>
          </div>
          {saved.length > 0 ? (
            <button
              type="button"
              onClick={addAllToCart}
              disabled={available.length === 0}
              className="inline-flex items-center gap-2 self-start rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:self-auto"
            >
              <ShoppingCart className="size-4" aria-hidden="true" />
              {available.length === 0 ? "No items in stock" : "Add all to cart"}
            </button>
          ) : null}
        </div>

        <div className="mt-8">
          {isError && items === undefined ? (
            <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-destructive/40 bg-surface px-6 py-16 text-center">
              <span className="grid size-16 place-items-center rounded-full bg-destructive/10 text-destructive">
                <AlertCircle className="size-7" aria-hidden="true" />
              </span>
              <h2 className="font-display text-xl font-extrabold">Could not load your wishlist</h2>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                Check your connection and try again. Your saved items are still stored in your
                account.
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="mt-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {isFetching ? "Trying again…" : "Try again"}
              </button>
            </div>
          ) : isPending ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-64 animate-pulse rounded-2xl bg-surface" />
              ))}
            </div>
          ) : saved.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border bg-surface px-6 py-16 text-center">
              <span className="grid size-16 place-items-center rounded-full bg-brand-green/15 text-brand-green">
                <Heart className="size-7" aria-hidden="true" />
              </span>
              <h2 className="font-display text-xl font-extrabold">
                {unavailableCount > 0 ? "No available saved items" : "Your wishlist is empty"}
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                Browse phones, chargers, cases, earbuds and power banks — tap the heart icon to save
                anything for later.
                {unavailableCount > 0
                  ? ` ${unavailableCount} saved item${unavailableCount === 1 ? " is" : "s are"} no longer available in the catalogue.`
                  : ""}
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-3">
                <Link
                  to="/shop"
                  className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Start shopping
                </Link>
                <Link
                  to="/deals"
                  className="rounded-xl border border-border bg-background px-6 py-3 text-sm font-semibold transition-colors hover:bg-surface"
                >
                  See today's deals
                </Link>
              </div>
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {saved.map((item) => {
                const p = item.products!;
                const price = effectivePrice(p);
                const discount = discountPercent(p);
                const image = productImage(p);
                const outOfStock = p.stock_quantity <= 0;

                return (
                  <li
                    key={item.id}
                    className="flex gap-4 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]"
                  >
                    <Link
                      to="/product/$slug"
                      params={{ slug: p.slug }}
                      className="size-28 shrink-0 overflow-hidden rounded-xl bg-surface"
                    >
                      <ProductImage src={image} alt={p.name} />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <h2 className="truncate text-sm font-semibold">
                        <Link
                          to="/product/$slug"
                          params={{ slug: p.slug }}
                          className="hover:text-primary"
                        >
                          {p.name}
                        </Link>
                      </h2>
                      {p.brand ? (
                        <p className="mt-0.5 text-xs text-muted-foreground">{p.brand}</p>
                      ) : null}

                      <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
                        <span className="whitespace-nowrap text-base font-bold">
                          {formatGHS(price)}
                        </span>
                        {discount > 0 ? (
                          <span className="whitespace-nowrap text-xs text-muted-foreground line-through">
                            {formatGHS(p.price)}
                          </span>
                        ) : null}
                      </p>

                      {outOfStock ? (
                        <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-destructive">
                          Out of stock
                        </p>
                      ) : null}

                      <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => {
                            const result = cart.add({
                              productId: p.id,
                              slug: p.slug,
                              name: p.name,
                              price,
                              originalPrice: discount > 0 ? getOriginalPrice(p) : null,
                              image,
                              stock: p.stock_quantity,
                            });
                            if (result.added === 0) {
                              toast.info("Maximum quantity already in your cart", {
                                description: `You already have all ${p.stock_quantity} available ${
                                  p.stock_quantity === 1 ? "unit" : "units"
                                } of ${p.name}.`,
                              });
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ShoppingCart className="size-3.5" aria-hidden="true" />
                          Add to cart
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem.mutate(p.id)}
                          disabled={removeItem.isPending}
                          aria-label={`Remove ${p.name} from wishlist`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-semibold transition-colors hover:bg-surface disabled:opacity-50"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {saved.length > 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-border bg-surface px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground">Wishlist total:</span>{" "}
            {available.length > 0
              ? `${formatGHS(total)} for ${available.length} available item${available.length === 1 ? "" : "s"}.`
              : "No saved items are currently in stock."}
            {outOfStockCount > 0 && available.length > 0
              ? ` ${outOfStockCount} out-of-stock item${outOfStockCount === 1 ? " is" : "s are"} excluded from the total.`
              : ""}
            {unavailableCount > 0
              ? ` ${unavailableCount} saved item${unavailableCount === 1 ? " is" : "s are"} no longer available.`
              : ""}{" "}
            Add available items to your cart to check out with delivery in Sunyani.
          </p>
        ) : null}
      </Container>
    </div>
  );
}
