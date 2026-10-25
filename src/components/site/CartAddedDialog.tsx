import { Link } from "@tanstack/react-router";
import { CheckCircle2, ShoppingBag } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProductImage } from "@/components/site/ProductImage";
import { useCart } from "@/lib/cart";
import { formatGHS } from "@/lib/site";

export function CartAddedDialog() {
  const { lastAdded, dismissAdded } = useCart();
  const open = Boolean(lastAdded);
  const originalPrice =
    lastAdded?.originalPrice != null && lastAdded.originalPrice > lastAdded.price
      ? lastAdded.originalPrice
      : null;
  const savings = lastAdded && originalPrice != null ? originalPrice - lastAdded.price : 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) dismissAdded();
      }}
    >
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0 sm:rounded-2xl">
        {lastAdded ? (
          <>
            <div className="flex flex-col items-center gap-2 border-b bg-brand-green/5 px-6 pb-5 pt-9 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-brand-green/15 text-brand-green">
                <CheckCircle2 className="size-6" aria-hidden="true" />
              </span>
              <DialogTitle className="font-display text-xl font-extrabold">
                Added to your cart
              </DialogTitle>
              <DialogDescription>
                {lastAdded.quantityAdded} {lastAdded.quantityAdded === 1 ? "item" : "items"} added
                to your basket.
              </DialogDescription>
            </div>

            <div className="space-y-5 p-6">
              <div className="flex gap-4 rounded-xl border border-border bg-surface/60 p-3">
                <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-surface">
                  <ProductImage src={lastAdded.image} alt={lastAdded.name} loading="eager" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-semibold leading-snug">
                    {lastAdded.name}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="text-sm font-bold text-brand-green">
                      {formatGHS(lastAdded.price)}
                    </span>
                    {originalPrice != null ? (
                      <>
                        <span className="text-xs text-muted-foreground line-through">
                          {formatGHS(originalPrice)}
                        </span>
                        <span className="rounded bg-brand-green px-1.5 py-0.5 text-[10px] font-bold text-brand-green-foreground">
                          Save {formatGHS(savings)}
                        </span>
                      </>
                    ) : null}
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Quantity added: {lastAdded.quantityAdded} · In cart: {lastAdded.quantityInCart}
                  </p>
                </div>
              </div>

              {lastAdded.atStockLimit ? (
                <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
                  You now have all {lastAdded.stock} available{" "}
                  {lastAdded.stock === 1 ? "unit" : "units"} of this item in your cart.
                </p>
              ) : null}

              <DialogFooter className="gap-2 sm:space-x-0">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full rounded-xl sm:w-auto"
                  onClick={dismissAdded}
                >
                  Continue shopping
                </Button>
                <Button asChild className="w-full rounded-xl sm:w-auto">
                  <Link to="/cart" onClick={dismissAdded}>
                    <ShoppingBag aria-hidden="true" />
                    View cart
                  </Link>
                </Button>
              </DialogFooter>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
