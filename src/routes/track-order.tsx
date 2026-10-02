import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { myOrdersQuery } from "@/lib/orders";
import { whatsappLink } from "@/lib/site";
import { OrderCard } from "@/components/site/OrderCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/track-order")({
  head: () => ({
    meta: [
      { title: "Track Your Order — iAURA Mobile, Sunyani" },
      { name: "description", content: "Check the status of your iAURA Mobile order, from packing in Sunyani to delivery anywhere in Ghana." },
      { property: "og:title", content: "Track Your Order — iAURA Mobile" },
      { property: "og:description", content: "See where your iAURA Mobile order is." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TrackOrderPage,
});

function TrackOrderPage() {
  const { user, loading } = useAuth();
  const orders = useQuery({ ...myOrdersQuery(user?.id ?? ""), enabled: !!user });
  const [code, setCode] = useState("");
  const q = code.trim().toUpperCase();
  const list = (orders.data ?? []).filter((o) => !q || o.order_number.toUpperCase().includes(q));

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">Track your order</h1>
      {!user ? (
        <div className="mt-6 rounded-2xl border bg-card p-6">
          <p className="text-muted-foreground">{loading ? "Checking your account…" : "Sign in with the account you ordered with to see your order status."}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild><Link to="/login">Sign in</Link></Button>
            <Button asChild variant="outline"><a href={whatsappLink("Hello iAURA Mobile, I'd like an update on my order.")} target="_blank" rel="noreferrer"><MessageCircle className="mr-2 h-4 w-4" />Ask on WhatsApp</a></Button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-6 max-w-sm space-y-1.5">
            <Label htmlFor="code">Order number</Label>
            <Input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. ORD-…" />
          </div>
          <div className="mt-6 space-y-4">
            {orders.isLoading && <div className="h-32 animate-pulse rounded-2xl bg-muted" />}
            {orders.isError && <p role="alert" className="text-sm text-destructive">Could not load your orders.</p>}
            {orders.data && list.length === 0 && <p className="text-muted-foreground">{q ? "No order with that number on your account." : "You have no orders yet."}</p>}
            {list.map((o) => <OrderCard key={o.id} order={o} showSteps />)}
          </div>
        </>
      )}
    </section>
  );
}
