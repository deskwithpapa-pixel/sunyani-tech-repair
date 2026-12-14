import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { formatGHS } from "@/lib/site";

export const Route = createFileRoute("/admin/activity")({
  component: () => (
    <AdminGuard permission="manage_admins" title="Activity log">
      <Activity />
    </AdminGuard>
  ),
});

type Change = { from?: unknown; to?: unknown };
type Details = {
  label?: string | null;
  by?: string | null;
  role?: string | null;
  from?: unknown;
  to?: unknown;
  changes?: Record<string, Change>;
} | null;

const RESOURCE_LABELS: Record<string, string> = {
  products: "Product",
  categories: "Category",
  orders: "Order",
  repair_requests: "Repair request",
  trade_in_requests: "Trade-in request",
  sell_requests: "Sell request",
  pre_order_requests: "Pre-order request",
  reviews: "Review",
  user_roles: "Team access",
  contact_messages: "Message",
};

const ROLE_LABELS: Record<string, string> = {
  super_admin: "super admin",
  admin: "admin",
  staff: "staff",
};

const PRICE_FIELDS = new Set(["price", "sale_price"]);

function money(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? formatGHS(n) : "none";
}

function show(value: unknown) {
  return value === null || value === undefined || value === "" ? "none" : String(value);
}

function describe(action: string, resource: string, d: Details): string {
  const thing = (RESOURCE_LABELS[resource] ?? resource.replace(/_/g, " ")).toLowerCase();
  const name = d?.label ? ` "${d.label}"` : "";
  const changes = d?.changes ?? {};

  if (action === "created") return `added ${thing}${name}`;
  if (action === "deleted") return `deleted ${thing}${name}`;
  if (action === "order_cancelled") return `cancelled order${name}`;
  if (action === "order_refunded") return `marked order${name} as refunded`;
  if (action === "payment_changed")
    return `changed payment on order${name} from ${show(d?.from)} to ${show(d?.to)}`;
  if (action === "status_changed")
    return `changed ${thing}${name} from ${show(d?.from)} to ${show(d?.to)}`;
  if (action === "note_updated") return `updated the notes on ${thing}${name}`;
  if (action === "marked_handled") return `marked ${thing}${name} as handled`;
  if (action === "published") return `published ${thing}${name}`;
  if (action === "hidden") return `hid ${thing}${name}`;
  const parts = Object.entries(changes).map(([field, c]) => {
    const nice = field === "stock_quantity" ? "stock" : field.replace(/_/g, " ");
    return PRICE_FIELDS.has(field)
      ? `${nice} ${money(c.from)} → ${money(c.to)}`
      : `${nice} ${show(c.from)} → ${show(c.to)}`;
  });
  if (parts.length && resource === "products")
    return `changed${name || ` ${thing}`}: ${parts.join(", ")}`;
  if (action === "stock_changed")
    return `changed stock of${name || ` ${thing}`} from ${show(d?.from)} to ${show(d?.to)}`;
  if (action.startsWith("status_")) return `set${name || ` ${thing}`} to ${action.slice(7)}`;
  if (parts.length) return `changed${name || ` ${thing}`}: ${parts.join(", ")}`;
  return `${action.replace(/_/g, " ")} ${thing}${name}`;
}

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-GH", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const PAGE = 200;

function Activity() {
  const [limit, setLimit] = useState(PAGE);
  const [who, setWho] = useState("all");
  const [what, setWhat] = useState("all");

  const log = useQuery({
    queryKey: ["admin", "activity", limit],
    queryFn: async () => {
      const [a, p] = await Promise.all([
        supabase
          .from("admin_activity")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(limit),
        supabase.from("profiles").select("id, full_name, email"),
      ]);
      if (a.error) throw a.error;
      const names = new Map((p.data ?? []).map((x) => [x.id, x.full_name || x.email || ""]));
      return a.data.map((r) => {
        const d = r.details as Details;
        const who = d?.by || (r.actor_id && names.get(r.actor_id)) || "Former staff";
        return { ...r, d, who, key: r.actor_id ?? who };
      });
    },
  });

  const people = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of log.data ?? []) m.set(r.key, r.who);
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [log.data]);

  const rows = (log.data ?? []).filter(
    (r) => (who === "all" || r.key === who) && (what === "all" || r.resource === what),
  );

  const groups = useMemo(() => {
    const g = new Map<string, typeof rows>();
    for (const r of rows) {
      const k = dayLabel(r.created_at);
      g.set(k, [...(g.get(k) ?? []), r]);
    }
    return [...g.entries()];
  }, [rows]);

  const select =
    "h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold">Activity log</h1>
        <p className="text-sm text-muted-foreground">
          Everything your admins and staff do, newest first. Only you can see this page, and entries
          cannot be edited or deleted.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={who}
          onChange={(e) => setWho(e.target.value)}
          className={select}
          aria-label="Filter by person"
        >
          <option value="all">Everyone</option>
          {people.map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
        <select
          value={what}
          onChange={(e) => setWhat(e.target.value)}
          className={select}
          aria-label="Filter by type"
        >
          <option value="all">All types</option>
          {Object.entries(RESOURCE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {log.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-muted" />}
      {log.isError && (
        <p role="alert" className="text-sm text-destructive">
          Could not load the activity log.
        </p>
      )}
      {log.data && rows.length === 0 && (
        <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">
          No matching staff actions recorded yet.
        </p>
      )}

      {groups.map(([day, items]) => (
        <section key={day}>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {day}
          </h2>
          <ul className="divide-y rounded-2xl border bg-card text-sm">
            {items.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-2 p-3">
                <span>
                  <span className="font-medium">{r.who}</span>
                  {r.d?.role ? (
                    <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                      {ROLE_LABELS[r.d.role] ?? r.d.role}
                    </span>
                  ) : null}{" "}
                  {describe(r.action, r.resource, r.d)}
                </span>
                <time dateTime={r.created_at} className="shrink-0 text-xs text-muted-foreground">
                  {new Date(r.created_at).toLocaleTimeString("en-GH", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {log.data && log.data.length >= limit ? (
        <button
          type="button"
          onClick={() => setLimit((n) => n + PAGE)}
          className="rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:bg-surface"
        >
          Load older entries
        </button>
      ) : null}
    </div>
  );
}
