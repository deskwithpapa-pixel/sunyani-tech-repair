import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/account")({
  validateSearch: (search: Record<string, unknown>) => ({
    tab: (search["tab"] as string) || undefined,
  }),
  component: AccountRoute,
});

function AccountRoute() {
  return <Navigate to="/dashboard" />;
}
