import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { adminErrorMessage } from "@/lib/permissions";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin/inventory")({
  component: () => (
    <AdminGuard permission="manage_inventory" title="Inventory">
      <Inventory />
    </AdminGuard>
  ),
});

function Inventory() {
  const qc = useQueryClient();
  const [onlyLow, setOnlyLow] = useState(false);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const items = useQuery({
    queryKey: ["admin", "inventory"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("id, name, sku, stock_quantity, status").eq("fulfilment_type", "own_stock").neq("status", "archived").order("stock_quantity").limit(1000);
      if (error) throw error;
      return data;
    },
  });
  const save = useMutation({
    mutationFn: async ({ id, qty }: { id: string; qty: number }) => {
      const { error } = await supabase.from("products").update({ stock_quantity: qty }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => { toast.success("Stock updated"); setEdits((e) => { const n = { ...e }; delete n[v.id]; return n; }); qc.invalidateQueries({ queryKey: ["admin"] }); },
    onError: (e: Error) => toast.error(adminErrorMessage(e)),
  });
  const list = (items.data ?? []).filter((p) => !onlyLow || p.stock_quantity <= 3);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Inventory</h1>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} />Low stock only</label>
      </div>
      {items.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-muted" />}
      {items.isError && <p role="alert" className="text-sm text-destructive">Could not load inventory.</p>}
      {items.data && list.length === 0 && <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">No products to show.</p>}
      <div className="divide-y rounded-2xl border bg-card">
        {list.map((p) => {
          const v = edits[p.id] ?? String(p.stock_quantity);
          const n = Number(v);
          const valid = Number.isInteger(n) && n >= 0 && n <= 100000;
          return (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <div><p className="font-medium">{p.name}</p><p className="text-xs text-muted-foreground">{p.sku ?? "No SKU"} · {p.status}</p></div>
              <div className="flex items-center gap-2">
                {p.stock_quantity <= 3 && <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs text-destructive">{p.stock_quantity === 0 ? "Out of stock" : "Low"}</span>}
                <input type="number" min={0} aria-label={`Stock for ${p.name}`} value={v} onChange={(e) => setEdits({ ...edits, [p.id]: e.target.value })} className="h-9 w-24 rounded-md border bg-background px-2" />
                <Button size="sm" disabled={!valid || n === p.stock_quantity || save.isPending} onClick={() => save.mutate({ id: p.id, qty: n })}>Save</Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
