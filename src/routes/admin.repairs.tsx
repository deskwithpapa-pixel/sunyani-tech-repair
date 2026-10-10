import { createFileRoute } from "@tanstack/react-router";
import { AdminRequests } from "@/components/admin/AdminRequests";

export const Route = createFileRoute("/admin/repairs")({
  component: () => (<div><h1 className="mb-4 font-display text-2xl font-bold">Repairs, trade-ins & sell requests</h1><AdminRequests /></div>),
});
