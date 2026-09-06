import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — iAURA Mobile" },
      {
        name: "description",
        content: "Checkout at iAURA Mobile, Sunyani. Online payment is not enabled yet — order via WhatsApp.",
      },
      { property: "og:title", content: "Checkout — iAURA Mobile" },
      { property: "og:description", content: "Online payment at iAURA Mobile is not enabled yet." },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  return (
    <PlaceholderPage
      eyebrow="Shopping"
      title="Checkout"
      description="Online payment is deliberately switched off for now. When ordering opens you will be able to confirm your details here and pay or reserve for pickup. Today, orders are arranged on WhatsApp or in the shop."
      bullets={[
        "Delivery or pickup details",
        "Order summary before you confirm",
        "Payment options added once they are verified",
      ]}
    />
  );
}
