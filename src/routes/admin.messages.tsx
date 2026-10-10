import { createFileRoute } from "@tanstack/react-router";
import { AdminMessages } from "@/components/admin/AdminRequests";

export const Route = createFileRoute("/admin/messages")({
  component: () => (<div><h1 className="mb-4 font-display text-2xl font-bold">Messages</h1><AdminMessages /></div>),
});
