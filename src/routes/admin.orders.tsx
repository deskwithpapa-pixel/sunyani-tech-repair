import { createFileRoute } from "@tanstack/react-router";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminOrders } from "@/components/admin/AdminOrders";

const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"] as const;

export const Route = createFileRoute("/admin/orders")({
  // Lets the dashboard link straight to "orders waiting to be confirmed", etc.
  validateSearch: (search: Record<string, unknown>): { status?: (typeof STATUSES)[number]; pay?: "unpaid" } => {
    const status = STATUSES.find((s) => s === search["status"]);
    return {
      ...(status ? { status } : {}),
      ...(search["pay"] === "unpaid" ? { pay: "unpaid" as const } : {}),
    };
  },
  component: OrdersPage,
});

function OrdersPage() {
  const { status, pay } = Route.useSearch();
  return (
    <AdminGuard permission="manage_orders" title="Orders">
      <div>
        <h1 className="mb-4 font-display text-2xl font-bold">Orders</h1>
        <AdminOrders {...(status ? { initialStatus: status } : {})} {...(pay ? { initialPay: pay } : {})} />
      </div>
    </AdminGuard>
  );
}
