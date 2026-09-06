import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/trade-in")({
  head: () => ({
    meta: [
      { title: "Trade-In Your Phone — iAURA Mobile, Sunyani" },
      {
        name: "description",
        content:
          "Trade in your old phone at iAURA Mobile in Sunyani, Ghana. Valuation and trade-in service coming soon.",
      },
      { property: "og:title", content: "Trade-In Your Phone — iAURA Mobile" },
      {
        property: "og:description",
        content: "Trade in your old device at iAURA Mobile, Sunyani. Service launching soon.",
      },
    ],
  }),
  component: TradeInPage,
});

function TradeInPage() {
  return (
    <PlaceholderPage
      eyebrow="Coming soon"
      title="Trade in your old device"
      description="We are preparing a trade-in service so you can put the value of an old phone towards your next one at our shop in Sunyani. Until it launches, talk to us directly and we will assess your device in person."
      bullets={[
        "Tell us your device brand, model, storage and condition",
        "Receive an indicative trade-in value before you visit",
        "Apply the value towards a device or accessories in store",
        "Track the status of your trade-in from your account",
      ]}
    />
  );
}
