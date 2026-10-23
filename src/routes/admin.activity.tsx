import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminGuard } from "@/components/admin/AdminGuard";

export const Route = createFileRoute("/admin/activity")({
  component: () => (
    <AdminGuard permission="view_reports" title="Activity log">
      <Activity />
    </AdminGuard>
  ),
});

function Activity() {
  const log = useQuery({
    queryKey: ["admin", "activity"],
    queryFn: async () => {
      const [a, p] = await Promise.all([
        supabase.from("admin_activity").select("*").order("created_at", { ascending: false }).limit(300),
        supabase.from("profiles").select("id, full_name, email"),
      ]);
      if (a.error) throw a.error;
      const names = new Map((p.data ?? []).map((x) => [x.id, x.full_name || x.email || "Staff"]));
      return a.data.map((r) => ({ ...r, who: (r.actor_id && names.get(r.actor_id)) || "Staff" }));
    },
  });
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold">Activity log</h1>
      {log.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-muted" />}
      {log.isError && <p role="alert" className="text-sm text-destructive">Could not load the activity log.</p>}
      {log.data?.length === 0 && <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">No staff actions recorded yet.</p>}
      <ul className="divide-y rounded-2xl border bg-card text-sm">
        {log.data?.map((r) => {
          const d = r.details as { from?: unknown; to?: unknown } | null;
          return (
            <li key={r.id} className="flex flex-wrap justify-between gap-2 p-3">
              <span><span className="font-medium">{r.who}</span> · {r.action.replace(/_/g, " ")} · {r.resource.replace(/_/g, " ")}
                {d?.from !== undefined && <span className="text-muted-foreground"> ({String(d.from)} → {String(d.to)})</span>}</span>
              <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("en-GH")}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
