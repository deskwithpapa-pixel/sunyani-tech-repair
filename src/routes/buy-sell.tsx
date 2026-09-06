import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/buy-sell")({
  head: () => ({
    meta: [
      { title: "Buy & Sell Phones — iAURA Mobile, Sunyani" },
      {
        name: "description",
        content:
          "Buy or sell pre-owned phones through iAURA Mobile in Sunyani, Ghana. Listings and checks launching soon.",
      },
      { property: "og:title", content: "Buy & Sell Phones — iAURA Mobile" },
      {
        property: "og:description",
        content: "A safer way to buy and sell used devices in Sunyani. Launching soon.",
      },
    ],
  }),
  component: BuySellPage,
});

function BuySellPage() {
  return (
    <PlaceholderPage
      eyebrow="Coming soon"
      title="Buy and sell pre-owned devices"
      description="We are building a safer way to buy and sell used phones in Sunyani, with every device checked by our technicians before it changes hands. Nothing is listed yet — get in touch and we will let you know the moment it opens."
      bullets={[
        "List a device you want to sell, with photos and condition notes",
        "Every listed device inspected by an iAURA technician",
        "Browse checked pre-owned phones with clear condition grades",
        "Handover and payment handled at our shop"
      ]}
    />
  );
}
