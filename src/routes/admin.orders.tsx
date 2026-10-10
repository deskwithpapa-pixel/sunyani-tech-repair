import { createFileRoute } from "@tanstack/react-router";
import { AdminOrders } from "@/components/admin/AdminOrders";

export const Route = createFileRoute("/admin/orders")({
  component: () => (<div><h1 className="mb-4 font-display text-2xl font-bold">Orders</h1><AdminOrders /></div>),
});
