import { createFileRoute } from "@tanstack/react-router";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminProducts } from "@/components/admin/AdminProducts";

export const Route = createFileRoute("/admin/products")({
  // "?new=1" opens the Add product form straight away (used by the dashboard button).
  validateSearch: (search: Record<string, unknown>): { new?: 1 } =>
    search["new"] === 1 || search["new"] === "1" ? { new: 1 } : {},
  component: ProductsPage,
});

function ProductsPage() {
  const { new: startNew } = Route.useSearch();
  return (
    <AdminGuard permission="manage_products" title="Products">
      <div>
        <h1 className="mb-4 font-display text-2xl font-bold">Products</h1>
        <AdminProducts startNew={startNew === 1} />
      </div>
    </AdminGuard>
  );
}
