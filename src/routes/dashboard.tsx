import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { myOrdersQuery } from "@/lib/orders";
import { OrderCard } from "@/components/site/OrderCard";
import { Button } from "@/components/ui/button";
import { DeleteAccountDialog } from "@/components/site/DeleteAccountDialog";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Your Account | iAura" },
      {
        name: "description",
        content: "See your iAura orders, order status and account details.",
      },
      { property: "og:title", content: "Your Account — iAura" },
      {
        property: "og:description",
        content: "Your orders and account details at iAura.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { user, loading, signOut, isAdmin } = useAuth();
  const orders = useQuery({ ...myOrdersQuery(user?.id ?? ""), enabled: !!user });

  if (loading)
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  if (!user) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Sign in to your account</h1>
        <p className="mt-2 text-muted-foreground">See your orders and their status.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <Link to="/login">Sign in</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/register">Create account</Link>
          </Button>
        </div>
      </section>
    );
  }

  const name = (user.user_metadata?.["full_name"] as string | undefined) || user.email || user.phone;
  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Welcome back</p>
          <h1 className="font-display text-3xl font-bold">{name}</h1>
          <p className="text-sm text-muted-foreground">{user.email || user.phone}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to="/wishlist">My wishlist</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/track-order">Track an order</Link>
          </Button>
          <Button variant="ghost" onClick={() => signOut()}>
            Sign out
          </Button>
        </div>
      </div>

      {!isAdmin && (
        <div className="mt-10 rounded-2xl border border-destructive/30 bg-card p-6">
          <h3 className="text-lg font-semibold text-destructive">Danger Zone</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Permanently delete your account and all associated data.
          </p>
          <div className="mt-4">
            {user.email ? (
              <DeleteAccountDialog email={user.email} />
            ) : (
              <p className="text-sm">
                To delete your account, message us on WhatsApp from the phone number you signed in with and we'll remove it.
              </p>
            )}
          </div>
        </div>
      )}

      <h2 className="mt-10 font-display text-xl font-semibold">Your orders</h2>
      <div className="mt-4 space-y-4">
        {orders.isLoading && <div className="h-32 animate-pulse rounded-2xl bg-muted" />}
        {orders.isError && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            Could not load your orders. Please refresh.
          </p>
        )}
        {orders.data?.length === 0 && (
          <div className="rounded-2xl border bg-card p-8 text-center">
            <p className="text-muted-foreground">You haven't placed any orders yet.</p>
            <Button asChild className="mt-4">
              <Link to="/shop">Start shopping</Link>
            </Button>
          </div>
        )}
        {orders.data?.map((o) => (
          <OrderCard key={o.id} order={o} />
        ))}
      </div>
    </section>
  );
}
