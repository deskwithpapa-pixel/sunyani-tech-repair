import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Circle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const KEY = "iaura.launchChecklist.v1";
type Saved = { hidden?: boolean; ticks?: Record<string, boolean> };

function load(): Saved {
  try { return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Saved; } catch { return {}; }
}
function save(v: Saved) {
  try { window.localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ }
}

type Item = { id: string; title: string; hint: string; done: boolean; manual?: boolean; to?: string; search?: Record<string, string | number> };

/** "Getting ready to launch" card. Steps tick themselves when the shop data says they're done. */
export function LaunchChecklist() {
  const [saved, setSaved] = useState<Saved>({});
  const [ready, setReady] = useState(false);
  useEffect(() => { setSaved(load()); setReady(true); }, []);

  const data = useQuery({
    queryKey: ["admin", "launch-checklist"],
    queryFn: async () => {
      const [products, cats, orders] = await Promise.all([
        supabase.from("products").select("id, status, images, fulfilment_type, stock_quantity").limit(500),
        supabase.from("categories").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("id", { count: "exact", head: true }),
      ]);
      const live = (products.data ?? []).filter((p) => p.status === "active");
      const noPhoto = live.filter((p) => !(p.images && p.images.length)).length;
      const noStock = live.filter((p) => p.fulfilment_type === "own_stock" && (p.stock_quantity ?? 0) <= 0).length;
      return { live: live.length, noPhoto, noStock, cats: cats.count ?? 0, orders: orders.count ?? 0 };
    },
  });

  if (!ready || saved.hidden || !data.data) return null;
  const d = data.data;
  const tick = (id: string) => !!saved.ticks?.[id];

  const items: Item[] = [
    { id: "product", title: "Add your first product", hint: "Upload a photo, type a name and price. It takes a minute.", done: d.live > 0, to: "/admin/products", search: { new: 1 } },
    { id: "photos", title: "Give every live product a photo", hint: d.noPhoto ? `${d.noPhoto} live product${d.noPhoto === 1 ? " has" : "s have"} no photo yet.` : "Photos make customers trust the shop.", done: d.live > 0 && d.noPhoto === 0, to: "/admin/products" },
    { id: "stock", title: "Set stock or a supplier", hint: d.noStock ? `${d.noStock} product${d.noStock === 1 ? " is" : "s are"} live with nothing in stock, so customers can't buy ${d.noStock === 1 ? "it" : "them"}.` : "Live products need stock, or mark them as supplier-delivered.", done: d.live > 0 && d.noStock === 0, to: "/admin/products" },
    { id: "cats", title: "Organise with categories", hint: "Categories help customers find things. You can also create one while adding a product.", done: d.cats > 0, to: "/admin/categories" },
    { id: "test", title: "Place a test order, then cancel it", hint: "Order as a customer would, confirm it here, then cancel it so stock goes back.", done: d.orders > 0 || tick("test"), manual: true },
    { id: "phone", title: "Look at the shop on your phone", hint: "Most customers will use a phone. Browse, add to basket and go to checkout.", done: tick("phone"), manual: true },
  ];
  const doneCount = items.filter((i) => i.done).length;
  if (doneCount === items.length) return null;

  const update = (next: Saved) => { setSaved(next); save(next); };
  const toggle = (id: string) => update({ ...saved, ticks: { ...saved.ticks, [id]: !tick(id) } });

  return (
    <section aria-label="Getting ready to launch" className="rounded-2xl border border-primary/30 bg-primary/5 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Getting ready to launch</h2>
          <p className="text-sm text-muted-foreground">{doneCount} of {items.length} done</p>
        </div>
        <button type="button" onClick={() => update({ ...saved, hidden: true })} className="text-xs text-muted-foreground hover:underline">Hide</button>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-background" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={doneCount}>
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(doneCount / items.length) * 100}%` }} />
      </div>
      <ul className="mt-4 space-y-3">
        {items.map((i) => (
          <li key={i.id} className="flex items-start gap-3">
            {i.manual ? (
              <button type="button" onClick={() => toggle(i.id)} aria-label={`${i.done ? "Untick" : "Tick"}: ${i.title}`} className="mt-0.5 shrink-0">
                {i.done ? <CheckCircle2 className="size-5 text-primary" /> : <Circle className="size-5 text-muted-foreground" />}
              </button>
            ) : i.done ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" /> : <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground" />}
            <div className="min-w-0 text-sm">
              <p className={`font-medium ${i.done ? "text-muted-foreground line-through" : ""}`}>
                {i.to && !i.done ? <Link to={i.to} {...(i.search ? { search: i.search } : {})} className="hover:underline">{i.title}</Link> : i.title}
              </p>
              {!i.done && <p className="text-xs text-muted-foreground">{i.hint}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
