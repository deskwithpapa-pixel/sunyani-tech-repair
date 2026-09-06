import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Your Dashboard — iAURA Mobile" },
      {
        name: "description",
        content: "Your iAURA Mobile dashboard for repairs, orders and saved items. Launching soon.",
      },
      { property: "og:title", content: "Your Dashboard — iAURA Mobile" },
      { property: "og:description", content: "Repairs, orders and wishlist in one place. Launching soon." },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <PlaceholderPage
      eyebrow="Accounts"
      title="Your dashboard"
      description="This is where your repairs, orders, wishlist and saved addresses will live once customer accounts are switched on. Nothing is stored yet."
      bullets={[
        "Live status of every repair you have booked",
        "Order history and delivery details",
        "Wishlist and saved addresses",
        "Update your contact details",
      ]}
    />
  );
}
