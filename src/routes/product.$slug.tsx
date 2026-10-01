import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Container } from "@/components/site/Section";
import { useCart } from "@/lib/cart";
import { discountPercent, effectivePrice, productImage, productQuery } from "@/lib/catalog";
import { formatGHS } from "@/lib/site";

export const Route = createFileRoute("/product/$slug")({
  head: () => ({
    meta: [
      { title: "Product | iAURA Mobile Sunyani" },
      { name: "description", content: "Product details from iAURA Mobile, Sunyani, Ghana." },
      { property: "og:title", content: "Product | iAURA Mobile" },
      { property: "og:description", content: "Product details from iAURA Mobile, Sunyani." },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const cart = useCart();
  const { data: p, isLoading, isError } = useQuery(productQuery(slug));

  if (isLoading) return <Container className="py-16"><div className="h-80 animate-pulse rounded-2xl bg-surface" /></Container>;
  if (isError || !p)
    return (
      <Container className="py-16 text-center">
        <h1 className="text-2xl font-bold">Product not found</h1>
        <Link to="/shop" className="mt-4 inline-block text-primary hover:underline">Back to shop</Link>
      </Container>
    );

  const price = effectivePrice(p);
  const discount = discountPercent(p);
  const image = productImage(p);
  const out = p.stock_quantity <= 0;

  return (
    <Container className="grid gap-10 py-12 md:grid-cols-2">
      <div className="aspect-square overflow-hidden rounded-2xl bg-surface">
        {image ? <img src={image} alt={p.name} className="size-full object-cover" /> : null}
      </div>
      <div>
        <Link to="/shop" className="text-xs text-muted-foreground hover:text-foreground">← Shop</Link>
        <h1 className="mt-3 text-3xl font-bold">{p.name}</h1>
        {p.brand ? <p className="mt-1 text-sm text-muted-foreground">{p.brand}</p> : null}
        <p className="mt-4 flex items-baseline gap-3">
          <span className="text-2xl font-bold">{formatGHS(price)}</span>
          {discount > 0 ? <span className="text-sm text-muted-foreground line-through">{formatGHS(p.price)}</span> : null}
        </p>
        <p className="mt-2 text-sm">{out ? "Out of stock" : `${p.stock_quantity} in stock`}</p>
        {p.description ? <p className="mt-6 text-sm leading-relaxed text-muted-foreground">{p.description}</p> : null}
        <button
          type="button"
          disabled={out}
          onClick={() => {
            cart.add({ productId: p.id, slug: p.slug, name: p.name, price, image, stock: p.stock_quantity });
            toast.success(`${p.name} added to cart`);
          }}
          className="mt-8 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-40"
        >
          Add to cart
        </button>
      </div>
    </Container>
  );
}
