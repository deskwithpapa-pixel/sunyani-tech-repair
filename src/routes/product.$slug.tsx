import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  Check,
  ChevronRight,
  Clock3,
  Heart,
  MessageCircle,
  ShoppingCart,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Container } from "@/components/site/Section";
import { ProductGrid } from "@/components/site/ProductGrid";
import { ProductImage } from "@/components/site/ProductImage";
import { QuantityStepper } from "@/components/site/QuantityStepper";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import {
  discountPercent,
  effectivePrice,
  getOriginalPrice,
  productImage,
  productImages,
  productQuery,
  wishlistQuery,
} from "@/lib/catalog";
import { formatGHS, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/product/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug} | iAURA Mobile` },
      {
        name: "description",
        content:
          "Buy genuine phones, accessories and repair parts at iAURA Mobile in Sunyani, Ghana.",
      },
      { property: "og:type", content: "product" },
    ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const cart = useCart();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: p, isPending, isError } = useQuery(productQuery(slug));
  const { data: wishlistItems } = useQuery(wishlistQuery(user?.id ?? null));
  const [activeImage, setActiveImage] = useState<string | null>(null);

  useEffect(() => {
    setActiveImage(null);
  }, [slug]);

  const toggleWishlist = useMutation({
    mutationFn: async ({ productId, saved }: { productId: string; saved: boolean }) => {
      if (!user) throw new Error("not-signed-in");
      if (saved) {
        const { error } = await supabase
          .from("wishlist_items")
          .delete()
          .eq("user_id", user.id)
          .eq("product_id", productId);
        if (error) throw error;
        return "removed" as const;
      }
      const { error } = await supabase
        .from("wishlist_items")
        .insert({ user_id: user.id, product_id: productId });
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

  if (isPending) {
    return (
      <Container className="grid gap-10 py-12 md:grid-cols-2">
        <div className="aspect-square animate-pulse rounded-2xl bg-surface" />
        <div className="space-y-4">
          <div className="h-4 w-40 animate-pulse rounded bg-surface" />
          <div className="h-10 w-3/4 animate-pulse rounded bg-surface" />
          <div className="h-6 w-32 animate-pulse rounded bg-surface" />
        </div>
      </Container>
    );
  }

  if (isError) {
    return (
      <Container className="py-16 text-center">
        <h1 className="text-2xl font-bold">Could not load this product</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We could not reach the catalog. Please refresh or try again shortly.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
        >
          Back to shop
        </Link>
      </Container>
    );
  }

  if (!p)
    return (
      <Container className="py-16 text-center">
        <h1 className="text-2xl font-bold">Product not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This product may have been removed or is not published yet.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
        >
          Back to shop
        </Link>
      </Container>
    );

  const price = effectivePrice(p);
  const discount = discountPercent(p);
  const originalPrice = getOriginalPrice(p);
  const images = productImages(p);
  const image = images[0] ?? productImage(p);
  const out = p.stock_quantity <= 0;
  const cartItem = cart.items.find((item) => item.productId === p.id);
  const categorySlug = p.categories?.slug;
  const categoryName = p.categories?.name;
  const saved = (wishlistItems ?? []).some((item) => item.product_id === p.id);
  const displayImage = activeImage ?? image;
  const specs = (p.specifications ?? {}) as Record<string, unknown>;
  const estimatedDelivery =
    typeof specs["estimated_delivery"] === "string" ? specs["estimated_delivery"].trim() : "";
  const preorderEta = estimatedDelivery || "10-21 days";
  const canBuy = !out;
  const preorderLink = whatsappLink(
    `[PRE-ORDER] Hello iAURA Mobile, I'd like to reserve the ${p.name} (${formatGHS(price)}). Please confirm availability, deposit and delivery timeline.`,
  );

  const addToCart = (options?: { quiet?: boolean }) =>
    cart.add(
      {
        productId: p.id,
        slug: p.slug,
        name: p.name,
        price,
        originalPrice: discount > 0 ? originalPrice : null,
        image,
        stock: p.stock_quantity,
        isPreorder: p.is_preorder,
      },
      1,
      options,
    );

  const showCartLimit = () =>
    toast.info("Maximum quantity already in your cart", {
      description: `You already have all ${p.stock_quantity} available ${
        p.stock_quantity === 1 ? "unit" : "units"
      } of ${p.name}.`,
    });

  return (
    <>
      <Container className="grid gap-10 py-12 md:grid-cols-2">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-surface">
            {discount > 0 ? (
              <span className="absolute left-3 top-3 z-10 rounded-md bg-brand-green px-2 py-0.5 text-xs font-bold text-brand-green-foreground">
                -{discount}% OFF
              </span>
            ) : null}
            <ProductImage src={displayImage} alt={p.name} loading="eager" />
          </div>
          {images.length > 1 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {images.slice(0, 4).map((img, idx) => (
                <button
                  key={img + idx}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={cn(
                    "relative h-16 w-16 overflow-hidden rounded-lg border bg-surface transition-all sm:h-20 sm:w-20",
                    displayImage === img ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/60",
                  )}
                  aria-label={`View image ${idx + 1} of ${p.name}`}
                >
                  <ProductImage src={img} alt={`${p.name} thumbnail ${idx + 1}`} />
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div>
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
          >
            <Link to="/" className="hover:text-foreground">Home</Link>
            <ChevronRight className="size-3" aria-hidden="true" />
            <Link to="/shop" className="hover:text-foreground">Shop</Link>
            {categorySlug ? (
              <>
                <ChevronRight className="size-3" aria-hidden="true" />
                <Link to="/category/$slug" params={{ slug: categorySlug }} className="hover:text-foreground">
                  {categoryName ?? "Category"}
                </Link>
              </>
            ) : null}
          </nav>

          <h1 className="mt-3 text-3xl font-bold">{p.name}</h1>
          {p.brand ? <p className="mt-1 text-sm text-muted-foreground">{p.brand}</p> : null}

          {p.is_original || p.is_preorder ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {p.is_original ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-950">
                  <BadgeCheck className="size-3.5" aria-hidden="true" />
                  100% Authentic / Quality Guaranteed
                </span>
              ) : null}
              {p.is_preorder ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-950 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                  <Clock3 className="size-3.5" aria-hidden="true" />
                  Pre-Order · {preorderEta}
                </span>
              ) : null}
            </div>
          ) : null}

          <p className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="text-2xl font-bold text-brand-green">{formatGHS(price)}</span>
            {originalPrice != null && discount > 0 ? (
              <span className="text-sm text-muted-foreground line-through">{formatGHS(originalPrice)}</span>
            ) : null}
            {discount > 0 ? (
              <span className="rounded-md bg-brand-green px-2 py-0.5 text-[10px] font-bold text-brand-green-foreground">
                -{discount}% OFF
              </span>
            ) : null}
          </p>
          {originalPrice != null && discount > 0 ? (
            <p className="mt-1 text-xs text-muted-foreground">
              You save {formatGHS(originalPrice - price)}
            </p>
          ) : null}

          <p className="mt-2 text-sm">
            {out ? (
              p.is_preorder ? (
                <span className="text-muted-foreground">Sourced to order — reserve on WhatsApp</span>
              ) : (
                <span className="text-destructive">Out of stock</span>
              )
            ) : (
              <span className="text-muted-foreground">{p.stock_quantity} in stock</span>
            )}
          </p>

          {p.description ? (
            <p className="mt-6 text-sm leading-relaxed text-muted-foreground">{p.description}</p>
          ) : null}

          <div className="mt-8 flex flex-wrap gap-3">
            {out && p.is_preorder ? (
              <a
                href={preorderLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <MessageCircle className="size-4" /> Reserve on WhatsApp
              </a>
            ) : (
              <>
                {cartItem ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      role="status"
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-green/10 px-4 text-sm font-semibold text-brand-green"
                    >
                      <Check className="size-4" aria-hidden="true" />
                      Added to Cart
                    </span>
                    <QuantityStepper
                      value={cartItem.quantity}
                      max={cartItem.stock}
                      onChange={(quantity) => cart.setQuantity(p.id, quantity)}
                      label={p.name}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => {
                      const result = addToCart();
                      if (result.added === 0) showCartLimit();
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ShoppingCart className="size-4" /> Add to cart
                  </button>
                )}
                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => {
                    if (!cartItem) {
                      const result = addToCart({ quiet: true });
                      if (result.added === 0) {
                        showCartLimit();
                        return;
                      }
                    }
                    void navigate({ to: "/checkout" });
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-border px-6 py-3 text-sm font-semibold transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Zap className="size-4 text-primary" /> Buy now
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => toggleWishlist.mutate({ productId: p.id, saved })}
              aria-label={saved ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
              aria-pressed={saved}
              disabled={toggleWishlist.isPending}
              className="grid size-12 place-items-center rounded-xl border border-border text-muted-foreground transition-colors hover:text-primary disabled:cursor-wait disabled:opacity-60"
            >
              <Heart className={`size-5 ${saved ? "fill-primary text-primary" : ""}`} />
            </button>
          </div>
        </div>
      </Container>

      {p.category_id ? (
        <Container className="border-t py-12">
          <h2 className="mb-6 text-xl font-bold">Related products</h2>
          <ProductGrid
            filters={{ categoryId: p.category_id, excludeId: p.id }}
            limit={4}
            emptyText="No other products in this category yet"
          />
        </Container>
      ) : null}
    </>
  );
}
