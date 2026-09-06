import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/track-repair")({
  head: () => ({
    meta: [
      { title: "Track Your Repair — iAURA Mobile, Sunyani" },
      {
        name: "description",
        content: "Follow the progress of your phone repair at iAURA Mobile in Sunyani, Ghana. Tracking launching soon.",
      },
      { property: "og:title", content: "Track Your Repair — iAURA Mobile" },
      { property: "og:description", content: "Repair tracking for iAURA Mobile customers is launching soon." },
    ],
  }),
  component: TrackRepairPage,
});

function TrackRepairPage() {
  return (
    <PlaceholderPage
      eyebrow="Repairs"
      title="Track your repair"
      description="Online repair tracking is being set up. Until it is ready, call or WhatsApp us with your name and device and we will tell you exactly where your repair stands."
      bullets={[
        "Look up a repair with your ticket number or phone number",
        "See each stage: received, diagnosed, in progress, ready",
        "Get a message when your device is ready for collection",
      ]}
    />
  );
}
