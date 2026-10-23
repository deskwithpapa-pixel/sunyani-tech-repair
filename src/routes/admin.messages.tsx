import { createFileRoute } from "@tanstack/react-router";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminMessages } from "@/components/admin/AdminRequests";

export const Route = createFileRoute("/admin/messages")({
  component: () => (
    <AdminGuard permission="manage_messages" title="Messages">
      <div><h1 className="mb-4 font-display text-2xl font-bold">Messages</h1><AdminMessages /></div>
    </AdminGuard>
  ),
});
