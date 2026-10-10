import { createFileRoute } from "@tanstack/react-router";
import { AdminProducts } from "@/components/admin/AdminProducts";

export const Route = createFileRoute("/admin/products")({
  component: () => (<div><h1 className="mb-4 font-display text-2xl font-bold">Products</h1><AdminProducts /></div>),
});
