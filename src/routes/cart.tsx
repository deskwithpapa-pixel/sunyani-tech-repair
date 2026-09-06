import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your Cart — iAURA Mobile" },
      {
        name: "description",
        content: "Your iAURA Mobile shopping cart. Online ordering is being set up — reach us on WhatsApp meanwhile.",
      },
      { property: "og:title", content: "Your Cart — iAURA Mobile" },
      { property: "og:description", content: "Online ordering at iAURA Mobile is being set up." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  return (
    <PlaceholderPage
      eyebrow="Shopping"
      title="Your cart is empty"
      description="Adding items to a cart is not live yet, because the real product catalogue is still being loaded. Everything in the shop right now is clearly marked as a sample. To order anything today, message us on WhatsApp and we will confirm availability and price."
      bullets={[
        "Add real products and quantities to your cart",
        "See a running total in Ghana cedis",
        "Choose pickup in Sunyani or delivery",
      ]}
    />
  );
}
