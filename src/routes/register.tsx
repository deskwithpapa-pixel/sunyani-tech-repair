import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create an Account — iAURA Mobile" },
      {
        name: "description",
        content: "Create an iAURA Mobile account to follow your repairs and orders. Registration launching soon.",
      },
      { property: "og:title", content: "Create an Account — iAURA Mobile" },
      { property: "og:description", content: "iAURA Mobile customer registration is launching soon." },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  return (
    <PlaceholderPage
      eyebrow="Accounts"
      title="Create an account"
      description="Registration is not open yet. When it is, an account will keep your repairs, orders and saved items in one place. In the meantime, everything can be arranged over WhatsApp or in the shop."
      bullets={[
        "Register with your name, phone number and email",
        "Your repairs and orders linked automatically",
        "Faster checkout with saved details",
      ]}
    />
  );
}
