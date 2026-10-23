import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { adminErrorMessage } from "@/lib/permissions";
import { AdminGuard } from "@/components/admin/AdminGuard";

export const Route = createFileRoute("/admin/reviews")({
  component: () => (
    <AdminGuard permission="manage_reviews" title="Reviews">
      <Reviews />
    </AdminGuard>
  ),
});

function Reviews() {
  const qc = useQueryClient();
  const reviews = useQuery({
    queryKey: ["admin", "reviews"],
    queryFn: async () => {
      const { data, error } = await supabase.from("reviews").select("*, products(name)").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data;
    },
  });
  const toggle = useMutation({
    mutationFn: async ({ id, v }: { id: string; v: boolean }) => {
      const { error } = await supabase.from("reviews").update({ is_published: v }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Review updated"); qc.invalidateQueries({ queryKey: ["admin", "reviews"] }); },
    onError: (e: Error) => toast.error(adminErrorMessage(e)),
  });
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold">Reviews</h1>
      {reviews.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-muted" />}
      {reviews.isError && <p role="alert" className="text-sm text-destructive">Could not load reviews.</p>}
      {reviews.data?.length === 0 && <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">No reviews yet.</p>}
      {reviews.data?.map((r) => (
        <article key={r.id} className="rounded-2xl border bg-card p-5 text-sm">
          <div className="flex justify-between gap-3">
            <div>
              <p className="font-semibold">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} · {r.products?.name ?? "Product"}</p>
              <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("en-GH")}</p>
            </div>
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={r.is_published} onChange={(e) => toggle.mutate({ id: r.id, v: e.target.checked })} />Published</label>
          </div>
          {r.title && <p className="mt-2 font-medium">{r.title}</p>}
          {r.comment && <p className="mt-1 whitespace-pre-wrap">{r.comment}</p>}
        </article>
      ))}
    </div>
  );
}
