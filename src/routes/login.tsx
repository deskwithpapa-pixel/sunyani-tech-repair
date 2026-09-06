import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/site/PlaceholderPage";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign In — iAURA Mobile" },
      {
        name: "description",
        content: "Sign in to your iAURA Mobile account to track repairs and orders. Accounts launching soon.",
      },
      { property: "og:title", content: "Sign In — iAURA Mobile" },
      { property: "og:description", content: "Customer accounts for iAURA Mobile are launching soon." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  return (
    <PlaceholderPage
      eyebrow="Accounts"
      title="Sign in"
      description="Customer accounts are not switched on yet. Once they are, you will be able to sign in here to follow your repairs, orders and saved items. For now, reach us on WhatsApp or by phone and we will help you directly."
      bullets={[
        "Sign in with email and password",
        "See every repair and order linked to your phone number",
        "Keep a wishlist and saved delivery addresses",
      ]}
    />
  );
}
