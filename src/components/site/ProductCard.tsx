import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart, ImageIcon, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { discountPercent, effectivePrice, productImage, type DbProduct } from "@/lib/catalog";
import { formatGHS } from "@/lib/site";

export function ProductCard({
  product,
  wishlisted = false,
}: {
  product: DbProduct;
  wishlisted?: boolean;
}) {
  const cart = useCart();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const price = effectivePrice(product);
  const discount = discountPercent(product);
  const image = productImage(product);
  const outOfStock = product.stock_quantity <= 0;

  const toggleWishlist = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("not-signed-in");
      if (wishlisted) {
        const { error } = await supabase
          .from("wishlist_items")
          .delete()
          .eq("user_id", user.id)
          .eq("product_id", product.id);
        if (error) throw error;
        return "removed" as const;
      }
      const { error } = await supabase
        .from("wishlist_items")
        .insert({ user_id: user.id, product_id: product.id });
      if (error && error.code !== "23505") throw error;
      return "added" as const;
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
      toast.success(result === "added" ? "Saved to your wishlist" : "Removed from your wishlist");
    },
    onError: (error: Error) => {
      if (error.message === "not-signed-in") toast.error("Sign in to use your wishlist");
      else toast.error("Could not update your wishlist");
    },
  });

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)] transition-shadow duration-200 hover:shadow-[var(--shadow-lift)]">
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        className="relative block aspect-square overflow-hidden bg-surface"
      >
        {image ? (
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <span className="grid size-full place-items-center text-muted-foreground">
            <ImageIcon className="size-8" />
          </span>
        )}
        {discount > 0 ? (
          <span className="absolute left-3 top-3 rounded-md bg-brand-green px-2 py-0.5 text-[10px] font-bold text-brand-green-foreground">
            -{discount}%
          </span>
        ) : null}
        {outOfStock ? (
          <span className="absolute bottom-3 left-3 rounded-md bg-ink/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            Out of stock
          </span>
        ) : null}
      </Link>

      <button
        type="button"
        onClick={() => toggleWishlist.mutate()}
        aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
        className="absolute"
        hidden
      />

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold leading-snug">
            <Link to="/product/$slug" params={{ slug: product.slug }} className="hover:text-primary">
              {product.name}
            </Link>
          </h3>
          <button
            type="button"
            onClick={() => toggleWishlist.mutate()}
            aria-label={
              wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`
            }
            aria-pressed={wishlisted}
            className="grid size-8 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:text-primary"
          >
            <Heart className={`size-4 ${wishlisted ? "fill-primary text-primary" : ""}`} />
          </button>
        </div>

        {product.brand ? (
          <p className="text-xs text-muted-foreground">{product.brand}</p>
        ) : null}

        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="whitespace-nowrap text-base font-bold">{formatGHS(price)}</span>
          {discount > 0 ? (
            <span className="whitespace-nowrap text-xs text-muted-foreground line-through">
              {formatGHS(product.price)}
            </span>
          ) : null}
        </p>

        <div className="mt-auto flex gap-2 pt-2">
          <Link
            to="/product/$slug"
            params={{ slug: product.slug }}
            className="flex-1 rounded-xl border border-border px-3 py-2 text-center text-xs font-semibold transition-colors hover:bg-surface"
          >
            Details
          </Link>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => {
              cart.add({
                productId: product.id,
                slug: product.slug,
                name: product.name,
                price,
                image,
                stock: product.stock_quantity,
              });
              toast.success(`${product.name} added to cart`);
            }}
            aria-label={`Add ${product.name} to cart`}
            className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShoppingCart className="size-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
