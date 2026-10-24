import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { discountPercent, effectivePrice, getOriginalPrice, productImage, type DbProduct } from "@/lib/catalog";
import { formatGHS } from "@/lib/site";
import { ProductImage } from "@/components/site/ProductImage";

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
  const navigate = useNavigate();
  const price = effectivePrice(product);
  const discount = discountPercent(product);
  const originalPrice = getOriginalPrice(product);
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
      toast.success(result === "added" ? "Saved to your wishlist" : "Removed from your wishlist", {
        action: {
          label: "View Wishlist",
          onClick: () => navigate({ to: "/wishlist" }),
        },
      });
    },
    onError: (error: Error) => {
      if (error.message === "not-signed-in") toast.error("Sign in to use your wishlist");
      else toast.error("Could not update your wishlist");
    },
  });

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-shadow duration-200 hover:shadow-[var(--shadow-lift)] md:rounded-2xl md:shadow-[var(--shadow-card)]">
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        className="relative block aspect-square overflow-hidden bg-surface"
      >
        <ProductImage
          src={image}
          alt={product.name}
          className="transition-transform duration-300 group-hover:scale-105"
        />
        {discount > 0 ? (
          <span className="absolute left-3 top-3 rounded-md bg-brand-green px-2 py-0.5 text-[10px] font-bold text-brand-green-foreground">
            -{discount}% OFF
          </span>
        ) : null}
        {outOfStock ? (
          <span className="absolute bottom-3 left-3 rounded-md bg-ink/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            Out of stock
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col gap-1.5 p-2.5 sm:gap-2 sm:p-4">
        <div className="flex items-start justify-between gap-1.5 sm:gap-2">
          <h3 className="text-xs font-semibold leading-snug line-clamp-2 sm:text-sm">
            <Link
              to="/product/$slug"
              params={{ slug: product.slug }}
              className="hover:text-primary"
            >
              {product.name}
            </Link>
          </h3>
          <button
            type="button"
            onClick={() => toggleWishlist.mutate()}
            aria-label={
              wishlisted
                ? `Remove ${product.name} from wishlist`
                : `Save ${product.name} to wishlist`
            }
            aria-pressed={wishlisted}
            className="grid size-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:text-primary sm:size-8"
          >
            <Heart className={`size-3.5 sm:size-4 ${wishlisted ? "fill-primary text-primary" : ""}`} />
          </button>
        </div>

        {product.brand ? <p className="hidden text-xs text-muted-foreground sm:block">{product.brand}</p> : null}

        <p className="flex flex-wrap items-baseline gap-x-1.5 sm:gap-x-2">
          <span className="whitespace-nowrap text-sm font-bold text-brand-green sm:text-base">{formatGHS(price)}</span>
          {originalPrice != null && discount > 0 ? (
            <span className="whitespace-nowrap text-[10px] text-muted-foreground line-through sm:text-xs">
              {formatGHS(originalPrice)}
            </span>
          ) : null}
        </p>

        <div className="mt-auto flex gap-1.5 pt-1.5 sm:gap-2 sm:pt-2">
          <Link
            to="/product/$slug"
            params={{ slug: product.slug }}
            className="hidden flex-1 rounded-xl border border-border px-3 py-2 text-center text-xs font-semibold transition-colors hover:bg-surface sm:block"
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
            className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:size-9 sm:rounded-xl"
          >
            <ShoppingCart className="size-3.5 sm:size-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
