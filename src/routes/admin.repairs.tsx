import { createFileRoute } from "@tanstack/react-router";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminRequests } from "@/components/admin/AdminRequests";

export const Route = createFileRoute("/admin/repairs")({
  component: () => (
    <AdminGuard permission="manage_repairs" title="Repairs & requests">
      <div><h1 className="mb-4 font-display text-2xl font-bold">Repairs, trade-ins &amp; sell requests</h1><AdminRequests /></div>
    </AdminGuard>
  ),
});
