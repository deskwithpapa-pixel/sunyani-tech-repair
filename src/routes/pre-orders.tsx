import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/pre-orders")({
  beforeLoad: () => {
    throw redirect({ to: "/pre-order" });
  },
});
