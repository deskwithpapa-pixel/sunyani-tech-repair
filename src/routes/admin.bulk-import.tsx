import { createFileRoute } from "@tanstack/react-router";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminBulkImport } from "@/components/admin/AdminBulkImport";

export const Route = createFileRoute("/admin/bulk-import")({
  head: () => ({
    meta: [
      { title: "Bulk product import — iAURA Mobile Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: () => (
    <AdminGuard permission="manage_products" title="Bulk product import">
      <AdminBulkImport />
    </AdminGuard>
  ),
});
