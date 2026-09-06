import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/track-order")({
  head: () => ({
    meta: [
      { title: "Track Your Order — iAURA Mobile, Sunyani" },
      {
        name: "description",
        content: "Follow your iAURA Mobile order from Sunyani, Ghana to your door. Order tracking launching soon.",
      },
      { property: "og:title", content: "Track Your Order — iAURA Mobile" },
      { property: "og:description", content: "Order tracking for iAURA Mobile customers is launching soon." },
    ],
  }),
  component: TrackOrderPage,
});

function TrackOrderPage() {
  return (
    <PlaceholderPage
      eyebrow="Shopping"
      title="Track your order"
      description="Order tracking arrives with online ordering. For anything you have already arranged with us, send us a WhatsApp message and we will update you right away."
      bullets={[
        "Look up an order with your order number",
        "See packing, dispatch and delivery stages",
        "Delivery or pickup confirmation",
      ]}
    />
  );
}
