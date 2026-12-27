import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Heart,
  ShoppingCart,
} from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import {
  discountPercent,
  effectivePrice,
  getOriginalPrice,
  productImage,
  productImages,
  type DbProduct,
  availableQuantity,
} from "@/lib/catalog";
import { formatGHS } from "@/lib/site";
import { ProductImage } from "@/components/site/ProductImage";
import { staggerMs, useAutoAdvance } from "@/lib/useAutoAdvance";
import { QuantityStepper } from "@/components/site/QuantityStepper";

export function ProductCard({
  product,
  wishlisted = false,
  variant = "default",
}: {
  product: DbProduct;
  wishlisted?: boolean;
  variant?: "default" | "original" | "preorder";
}) {
  const cart = useCart();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const price = effectivePrice(product);
  const discount = discountPercent(product);
  const originalPrice = getOriginalPrice(product);
  const images = productImages(product);
  const [activeImage, setActiveImage] = useState(0);
  const image = images[activeImage] ?? productImage(product);
  const outOfStock = availableQuantity(product) <= 0;
  const cartItem = cart.items.find((item) => item.productId === product.id);
  const gallery = images.length > 1;
  const [paused, setPaused] = useState(false);
  const showPreviousImage = () =>
    setActiveImage((index) => (index - 1 + images.length) % images.length);
  const showNextImage = () => setActiveImage((index) => (index + 1) % images.length);
  useAutoAdvance({
    active: gallery && !paused,
    index: activeImage,
    intervalMs: staggerMs(product.id),
    onAdvance: showNextImage,
  });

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
    <article
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-shadow duration-200 hover:shadow-[var(--shadow-lift)] md:rounded-2xl md:shadow-[var(--shadow-card)]"
    >
      <div className="relative aspect-square overflow-hidden bg-surface">
        <Link
          to="/product/$slug"
          params={{ slug: product.slug }}
          className="relative block size-full"
        >
          {gallery ? (
            images.map((img, index) => (
              <ProductImage
                key={img + index}
                src={img}
                alt={index === activeImage ? product.name : ""}
                className={`absolute inset-0 transition-[opacity,transform] duration-500 group-hover:scale-105 ${
                  index === activeImage ? "opacity-100" : "opacity-0"
                }`}
              />
            ))
          ) : (
            <ProductImage
              src={image}
              alt={product.name}
              className="transition-transform duration-300 group-hover:scale-105"
            />
          )}
        </Link>
        <div className="pointer-events-none absolute left-2 top-2 z-10 flex max-w-[calc(100%-1rem)] flex-col items-start gap-1 whitespace-nowrap sm:left-3 sm:top-3 sm:max-w-[calc(100%-1.5rem)]">
          {discount > 0 ? (
            <span className="rounded-md bg-brand-green px-2 py-0.5 text-[10px] font-bold text-brand-green-foreground">
              -{discount}% OFF
            </span>
          ) : null}
          {product.is_original || variant === "original" ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-brand-green px-2 py-0.5 text-[10px] font-bold text-brand-green-foreground shadow-sm">
              <BadgeCheck className="size-3" aria-hidden="true" />
              Original
            </span>
          ) : null}
          {product.is_preorder || variant === "preorder" ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground shadow-sm">
              <Clock3 className="size-3" aria-hidden="true" />
              Pre-order
            </span>
          ) : null}
        </div>
        {gallery ? (
          <>
            <button
              type="button"
              onClick={showPreviousImage}
              aria-label={`Previous image of ${product.name}`}
              className="absolute left-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-background/85 text-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-background sm:size-8"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={showNextImage}
              aria-label={`Next image of ${product.name}`}
              className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-background/85 text-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-background sm:size-8"
            >
              <ChevronRight className="size-4" />
            </button>
            <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-ink/60 px-2 py-1 backdrop-blur-sm">
              {images.map((img, index) => (
                <button
                  key={img + index}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={`View image ${index + 1} of ${product.name}`}
                  aria-current={index === activeImage}
                  className={`size-1.5 rounded-full transition-colors ${
                    index === activeImage ? "bg-white" : "bg-white/45"
                  }`}
                />
              ))}
            </div>
          </>
        ) : null}
        {outOfStock ? (
          <span className="absolute bottom-3 left-3 rounded-md bg-ink/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            Out of stock
          </span>
        ) : null}
      </div>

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
            <Heart
              className={`size-3.5 sm:size-4 ${wishlisted ? "fill-primary text-primary" : ""}`}
            />
          </button>
        </div>

        {product.brand ? (
          <p className="hidden text-xs text-muted-foreground sm:block">{product.brand}</p>
        ) : null}

        <p className="flex flex-wrap items-baseline gap-x-1.5 sm:gap-x-2">
          <span className="whitespace-nowrap text-sm font-bold text-brand-green sm:text-base">
            {formatGHS(price)}
          </span>
          {originalPrice != null && discount > 0 ? (
            <span className="whitespace-nowrap text-[10px] text-muted-foreground line-through sm:text-xs">
              {formatGHS(originalPrice)}
            </span>
          ) : null}
        </p>

        <div className="mt-auto space-y-1.5 pt-1.5 sm:space-y-2 sm:pt-2">
          <div className="flex gap-1.5 sm:gap-2">
            <Link
              to="/product/$slug"
              params={{ slug: product.slug }}
              className="hidden flex-1 rounded-xl border border-border px-3 py-2 text-center text-xs font-semibold transition-colors hover:bg-surface sm:block"
            >
              Details
            </Link>
            {product.is_preorder ? (
              <Link
                to="/pre-order"
                search={{ item: product.name, product: product.id }}
                aria-label={`Pre-order ${product.name}`}
                className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-2 text-[10px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:h-9 sm:rounded-xl sm:text-xs"
              >
                <Clock3 className="size-3.5 sm:size-4" />
                Pre-order this
              </Link>
            ) : cartItem ? (
              <span
                role="status"
                className="flex h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-brand-green/10 px-2 text-[10px] font-bold text-brand-green sm:h-9 sm:rounded-xl sm:text-xs"
              >
                <Check className="size-3.5 sm:size-4" aria-hidden="true" />
                Added to Basket
              </span>
            ) : variant === "preorder" && outOfStock ? (
              <Link
                to="/product/$slug"
                params={{ slug: product.slug }}
                aria-label={`Reserve ${product.name}`}
                className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-2 text-[10px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:h-9 sm:rounded-xl sm:text-xs"
              >
                <Clock3 className="size-3.5 sm:size-4" />
                Reserve
              </Link>
            ) : (
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  cart.add({
                    productId: product.id,
                    slug: product.slug,
                    name: product.name,
                    price,
                    originalPrice: discount > 0 ? originalPrice : null,
                    image,
                    stock: availableQuantity(product),
                    isPreorder: product.is_preorder,
                  });
                }}
                aria-label={`Add ${product.name} to basket`}
                className="flex h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-primary px-2 text-[10px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:rounded-xl sm:text-xs"
              >
                <ShoppingCart className="size-3.5 sm:size-4" />
                Add to Basket
              </button>
            )}
          </div>
          {cartItem ? (
            <QuantityStepper
              value={cartItem.quantity}
              max={cartItem.stock}
              onChange={(quantity) => cart.setQuantity(product.id, quantity)}
              label={product.name}
              size="sm"
              className="w-full"
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}
