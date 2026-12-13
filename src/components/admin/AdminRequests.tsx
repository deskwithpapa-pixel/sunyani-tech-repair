import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { adminErrorMessage } from "@/lib/permissions";
import { RequestPhotos } from "@/components/admin/RequestPhotos";

type ReqStatus = Database["public"]["Enums"]["request_status"];
const STATUSES: ReqStatus[] = ["submitted", "reviewing", "quoted", "accepted", "in_progress", "ready", "completed", "declined", "cancelled"];
type Table = "repair_requests" | "trade_in_requests" | "sell_requests" | "pre_order_requests";
const TABS: { id: Table; label: string }[] = [
  { id: "repair_requests", label: "Repairs" },
  { id: "trade_in_requests", label: "Trade-ins" },
  { id: "sell_requests", label: "Sell requests" },
  { id: "pre_order_requests", label: "Pre-orders" },
];

type Row = {
  id: string; tracking_code: string; customer_name: string; phone: string; email: string | null;
  device_brand?: string; device_model?: string | null; status: ReqStatus; admin_notes: string | null; created_at: string;
  issue?: string; description?: string | null; condition?: string; faults?: string | null; asking_price?: number | null; storage?: string | null;
  image_urls?: string[] | null;
  item_name?: string; details?: string | null; quantity?: number;
};

export function AdminRequests() {
  const qc = useQueryClient();
  const [table, setTable] = useState<Table>("repair_requests");
  const reqs = useQuery({
    queryKey: ["admin", table],
    queryFn: async () => {
      const { data, error } = await supabase.from(table).select("*").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data as unknown as Row[];
    },
  });
  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: { status?: ReqStatus; admin_notes?: string } }) => {
      const { error } = await supabase.from(table).update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Request updated"); qc.invalidateQueries({ queryKey: ["admin", table] }); },
    onError: (e: Error) => toast.error(adminErrorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTable(t.id)} className={`rounded-full px-4 py-1.5 text-sm ${table === t.id ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{t.label}</button>
        ))}
      </div>
      {reqs.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-muted" />}
      {reqs.isError && <p role="alert" className="text-sm text-destructive">Could not load requests.</p>}
      {reqs.data?.length === 0 && <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">No requests yet.</p>}
      {reqs.data?.map((r) => (
        <article key={r.id} className="rounded-2xl border bg-card p-5 text-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-mono font-bold">{r.tracking_code}</p>
              <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("en-GH")}</p>
              <p className="mt-1">{r.customer_name} · {r.phone}{r.email ? ` · ${r.email}` : ""}</p>
              {r.item_name ? (
                <p className="font-medium">{r.item_name}{r.quantity && r.quantity > 1 ? ` × ${r.quantity}` : ""}</p>
              ) : (
                <p className="font-medium">{r.device_brand} {r.device_model}{r.storage ? ` · ${r.storage}` : ""}</p>
              )}
              {r.issue && <p>Issue: {r.issue}</p>}
              {r.condition && <p>Condition: {r.condition}</p>}
              {r.asking_price != null && <p>Asking: GH₵ {r.asking_price}</p>}
              {(r.description || r.faults || r.details) && <p className="text-muted-foreground">{r.description ?? r.faults ?? r.details}</p>}
              <RequestPhotos urls={r.image_urls ?? []} />
            </div>
            <select aria-label="Request status" value={r.status} onChange={(e) => update.mutate({ id: r.id, patch: { status: e.target.value as ReqStatus } })} className="h-9 rounded-md border bg-background px-2 text-sm capitalize">
              {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
            </select>
          </div>
          <textarea
            aria-label="Staff notes"
            defaultValue={r.admin_notes ?? ""}
            placeholder="Staff notes (private)"
            rows={2}
            className="mt-3 w-full rounded-md border bg-background p-2 text-sm"
            onBlur={(e) => e.target.value !== (r.admin_notes ?? "") && update.mutate({ id: r.id, patch: { admin_notes: e.target.value.slice(0, 2000) } })}
          />
        </article>
      ))}
    </div>
  );
}

export function AdminMessages() {
  const qc = useQueryClient();
  const msgs = useQuery({
    queryKey: ["admin", "messages"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data;
    },
  });
  const toggle = useMutation({
    mutationFn: async ({ id, v }: { id: string; v: boolean }) => {
      const { error } = await supabase.from("contact_messages").update({ is_handled: v }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "messages"] }),
    onError: (e: Error) => toast.error(adminErrorMessage(e)),
  });
  return (
    <div className="space-y-4">
      {msgs.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-muted" />}
      {msgs.isError && <p role="alert" className="text-sm text-destructive">Could not load messages.</p>}
      {msgs.data?.length === 0 && <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">No messages yet.</p>}
      {msgs.data?.map((m) => (
        <article key={m.id} className={`rounded-2xl border bg-card p-5 text-sm ${m.is_handled ? "opacity-60" : ""}`}>
          <div className="flex justify-between gap-3">
            <div><p className="font-semibold">{m.subject || "Message"}</p><p className="text-xs text-muted-foreground">{m.name} · {m.phone} {m.email} · {new Date(m.created_at).toLocaleString("en-GH")}</p></div>
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={m.is_handled} onChange={(e) => toggle.mutate({ id: m.id, v: e.target.checked })} />Handled</label>
          </div>
          <p className="mt-2 whitespace-pre-wrap">{m.message}</p>
        </article>
      ))}
    </div>
  );
}
