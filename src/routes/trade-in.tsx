import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/trade-in")({
  beforeLoad: () => {
    throw redirect({
      to: "/services",
      search: { tab: "trade-in" },
      replace: true,
    });
  },
});
