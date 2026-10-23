import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { adminErrorMessage } from "@/lib/permissions";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin/categories")({
  component: () => (
    <AdminGuard permission="manage_products" title="Categories">
      <Categories />
    </AdminGuard>
  ),
});

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function Categories() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const cats = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
  const done = () => qc.invalidateQueries({ queryKey: ["admin", "categories"] });
  const add = useMutation({
    mutationFn: async () => {
      const n = name.trim().slice(0, 60);
      if (!n) throw new Error("Enter a name");
      const { error } = await supabase.from("categories").insert({ name: n, slug: slugify(n), sort_order: (cats.data?.length ?? 0) + 1 });
      if (error) throw error;
    },
    onSuccess: () => { setName(""); toast.success("Category added"); done(); },
    onError: (e: Error) => toast.error(adminErrorMessage(e)),
  });
  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: { name?: string; is_active?: boolean; sort_order?: number } }) => {
      const { error } = await supabase.from("categories").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: done,
    onError: (e: Error) => toast.error(adminErrorMessage(e)),
  });
  const list = cats.data ?? [];
  const move = (i: number, dir: -1 | 1) => {
    const a = list[i], b = list[i + dir];
    if (!a || !b) return;
    update.mutate({ id: a.id, patch: { sort_order: b.sort_order } });
    update.mutate({ id: b.id, patch: { sort_order: a.sort_order } });
  };

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold">Categories</h1>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name" aria-label="New category name" className="h-9 flex-1 max-w-sm rounded-md border bg-background px-3 text-sm" />
        <Button type="submit" size="sm" disabled={add.isPending}>Add</Button>
      </form>
      {cats.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-muted" />}
      {cats.isError && <p role="alert" className="text-sm text-destructive">Could not load categories.</p>}
      <div className="divide-y rounded-2xl border bg-card">
        {list.map((c, i) => (
          <div key={c.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
            <div className="flex flex-col">
              <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="px-1 disabled:opacity-30">▲</button>
              <button aria-label="Move down" disabled={i === list.length - 1} onClick={() => move(i, 1)} className="px-1 disabled:opacity-30">▼</button>
            </div>
            <input defaultValue={c.name} aria-label="Category name" className="h-9 flex-1 rounded-md border bg-background px-2"
              onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== c.name) update.mutate({ id: c.id, patch: { name: v.slice(0, 60) } }); }} />
            <span className="font-mono text-xs text-muted-foreground">/{c.slug}</span>
            <label className="flex items-center gap-2"><input type="checkbox" checked={c.is_active} onChange={(e) => update.mutate({ id: c.id, patch: { is_active: e.target.checked } })} />Visible</label>
          </div>
        ))}
      </div>
    </div>
  );
}
