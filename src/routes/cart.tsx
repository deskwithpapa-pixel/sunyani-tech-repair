import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/lib/cart";
import { formatGHS } from "@/lib/site";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const FREE_DELIVERY_MIN = 350;

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your Basket — iAURA Mobile Sunyani" },
      { name: "description", content: "Review the phones and accessories in your iAURA Mobile basket before checkout. Pickup in Sunyani or delivery across Ghana." },
      { property: "og:title", content: "Your Basket — iAURA Mobile" },
      { property: "og:description", content: "Review your basket and check out with iAURA Mobile, Sunyani." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, subtotal, count, setQuantity, remove, clear } = useCart();
  const [removeTarget, setRemoveTarget] = useState<{ productId: string; name: string } | null>(null);

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary">
          <ShoppingBag className="h-9 w-9" />
        </div>
        <h1 className="font-display text-3xl font-bold">Your basket is empty</h1>
        <p className="mt-3 text-muted-foreground">Browse phones and accessories and add what you need.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild><Link to="/shop">Go to shop</Link></Button>
          <Button asChild variant="outline"><Link to="/accessories">Accessories</Link></Button>
        </div>
      </section>
    );
  }

  const remaining = FREE_DELIVERY_MIN - subtotal;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">Your basket <span className="text-muted-foreground text-lg">({count} item{count === 1 ? "" : "s"})</span></h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-4">
          {items.map((i) => (
            <li key={i.productId} className="flex gap-4 rounded-2xl border bg-card p-4 shadow-sm">
              <Link to="/product/$slug" params={{ slug: i.slug }} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-muted">
                {i.image && <img src={i.image} alt={i.name} className="h-full w-full object-cover" />}
              </Link>
              <div className="flex flex-1 flex-col">
                <div className="flex justify-between gap-3">
                  <Link to="/product/$slug" params={{ slug: i.slug }} className="font-semibold hover:text-primary">{i.name}</Link>
                  <button onClick={() => setRemoveTarget({ productId: i.productId, name: i.name })} aria-label={`Remove ${i.name}`} className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-sm text-muted-foreground">{formatGHS(i.price)} each · {i.stock > 0 ? `${i.stock} in stock` : "Check availability"}</p>
                <div className="mt-auto flex items-center justify-between pt-3">
                  <div className="flex items-center rounded-full border">
                    <button className="p-2" aria-label="Decrease" onClick={() => setQuantity(i.productId, i.quantity - 1)}><Minus className="h-4 w-4" /></button>
                    <span className="w-8 text-center text-sm font-medium">{i.quantity}</span>
                    <button className="p-2 disabled:opacity-40" aria-label="Increase" disabled={i.stock > 0 && i.quantity >= i.stock} onClick={() => setQuantity(i.productId, i.quantity + 1)}><Plus className="h-4 w-4" /></button>
                  </div>
                  <span className="font-semibold">{formatGHS(i.price * i.quantity)}</span>
                </div>
              </div>
            </li>
          ))}
          <div className="flex justify-between pt-2 text-sm">
            <Link to="/shop" className="text-primary hover:underline">← Continue shopping</Link>
            <button
              onClick={() => {
                clear();
                toast.success("Basket cleared");
              }}
              className="text-muted-foreground hover:text-destructive"
            >
              Clear basket
            </button>
          </div>
        </ul>

        <aside className="h-fit rounded-2xl border bg-card p-6 shadow-sm lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-semibold">Summary</h2>
          <div className="mt-4 flex justify-between"><span>Subtotal</span><span className="font-semibold">{formatGHS(subtotal)}</span></div>
          <p className="mt-1 text-xs text-muted-foreground">Delivery is calculated at checkout.</p>
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-primary/10 p-3 text-sm">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            {remaining > 0
              ? <span>Add {formatGHS(remaining)} more for free Sunyani or Accra delivery.</span>
              : <span>You qualify for free Sunyani or Accra delivery.</span>}
          </div>
          <Button asChild className="mt-6 w-full" size="lg"><Link to="/checkout">Proceed to checkout</Link></Button>
        </aside>
      </div>

      <AlertDialog open={!!removeTarget} onOpenChange={(open) => !open && setRemoveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove item from basket?</AlertDialogTitle>
            <AlertDialogDescription>
              {removeTarget ? `"${removeTarget.name}" will be removed from your basket. You can add it again from the shop.` : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Item</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (removeTarget) remove(removeTarget.productId);
                setRemoveTarget(null);
              }}
            >
              Remove Item
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
