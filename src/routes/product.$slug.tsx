import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Heart, ShoppingCart, Zap } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Container } from "@/components/site/Section";
import { ProductGrid } from "@/components/site/ProductGrid";
import { ProductImage } from "@/components/site/ProductImage";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import {
  discountPercent,
  effectivePrice,
  productImage,
  productQuery,
  wishlistQuery,
} from "@/lib/catalog";
import { formatGHS } from "@/lib/site";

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
  const image = productImage(p);
  const out = p.stock_quantity <= 0;
  const categorySlug = p.categories?.slug;
  const categoryName = p.categories?.name;
  const saved = (wishlistItems ?? []).some((item) => item.product_id === p.id);

  const addToCart = () => {
    cart.add({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      price,
      image,
      stock: p.stock_quantity,
    });
  };

  return (
    <>
      <Container className="grid gap-10 py-12 md:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-2xl bg-surface">
          <ProductImage src={image} alt={p.name} loading="eager" />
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

          <p className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="text-2xl font-bold">{formatGHS(price)}</span>
            {discount > 0 ? (
              <span className="text-sm text-muted-foreground line-through">{formatGHS(p.price)}</span>
            ) : null}
            {discount > 0 ? (
              <span className="rounded-md bg-brand-green px-2 py-0.5 text-[10px] font-bold text-brand-green-foreground">
                -{discount}%
              </span>
            ) : null}
          </p>

          <p className="mt-2 text-sm">
            {out ? (
              <span className="text-destructive">Out of stock</span>
            ) : (
              <span className="text-muted-foreground">{p.stock_quantity} in stock</span>
            )}
          </p>

          {p.description ? (
            <p className="mt-6 text-sm leading-relaxed text-muted-foreground">{p.description}</p>
          ) : null}

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={out}
              onClick={() => {
                addToCart();
                toast.success(`${p.name} added to cart`);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShoppingCart className="size-4" /> Add to cart
            </button>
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
            <button
              type="button"
              disabled={out}
              onClick={() => {
                addToCart();
                toast.success(`${p.name} added to cart`);
                void navigate({ to: "/checkout" });
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-border px-6 py-3 text-sm font-semibold transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Zap className="size-4 text-primary" /> Buy now
            </button>
          </div>
        </div>
      </Container>

      {p.category_id ? (
        <Container className="border-t py-12">
          <h2 className="mb-6 text-xl font-bold">Related products</h2>
          <ProductGrid
            filters={{ categoryId: p.category_id }}
            excludeIds={[p.id]}
            limit={4}
            emptyText="No other products in this category yet"
          />
        </Container>
      ) : null}
    </>
  );
}
