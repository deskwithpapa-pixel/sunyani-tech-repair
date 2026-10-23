import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { adminErrorMessage } from "@/lib/permissions";
import { formatGHS } from "@/lib/site";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ProductImageUpload } from "@/components/admin/ProductImageUpload";

type Product = Database["public"]["Tables"]["products"]["Row"];
type Status = Database["public"]["Enums"]["product_status"];

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const empty = { name: "", slug: "", sku: "", category_id: "", brand: "", description: "", price: "", sale_price: "", stock_quantity: "0", images: [] as string[], status: "draft" as Status, is_featured: false, is_flash_deal: false, flash_deal_ends_at: "" };
type Form = typeof empty;

const toForm = (p: Product): Form => ({
  name: p.name, slug: p.slug, sku: p.sku ?? "", category_id: p.category_id ?? "", brand: p.brand ?? "", description: p.description ?? "",
  price: String(p.price), sale_price: p.sale_price == null ? "" : String(p.sale_price), stock_quantity: String(p.stock_quantity),
  images: (p.images ?? []) as string[], status: p.status, is_featured: p.is_featured, is_flash_deal: p.is_flash_deal,
  flash_deal_ends_at: p.flash_deal_ends_at ? p.flash_deal_ends_at.slice(0, 16) : "",
});

export function AdminProducts() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<{ id: string | null; form: Form } | null>(null);
  const [search, setSearch] = useState("");

  const products = useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const categories = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("id, name").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const save = useMutation({
    mutationFn: async ({ id, form }: { id: string | null; form: Form }) => {
      const price = Number(form.price);
      const sale = form.sale_price.trim() ? Number(form.sale_price) : null;
      const stock = Number.parseInt(form.stock_quantity, 10);
      if (!form.name.trim()) throw new Error("Name is required");
      if (!Number.isFinite(price) || price < 0) throw new Error("Enter a valid price");
      if (sale !== null && (!Number.isFinite(sale) || sale < 0 || sale >= price)) throw new Error("Sale price must be lower than the price");
      if (!Number.isInteger(stock) || stock < 0) throw new Error("Enter a valid stock quantity");
      const row = {
        name: form.name.trim(), slug: slugify(form.slug || form.name), sku: form.sku.trim() || null,
        category_id: form.category_id || null, brand: form.brand.trim() || null,         description: form.description.trim() || null,
        price, sale_price: sale, stock_quantity: stock,
        images: form.images,
        status: form.status, is_featured: form.is_featured, is_flash_deal: form.is_flash_deal,
        flash_deal_ends_at: form.is_flash_deal && form.flash_deal_ends_at ? new Date(form.flash_deal_ends_at).toISOString() : null,
      };
      const { error } = id ? await supabase.from("products").update(row).eq("id", id) : await supabase.from("products").insert({ ...row, specifications: {} });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Product saved");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (e: Error) => toast.error(adminErrorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").update({ status: "archived" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Product archived"); qc.invalidateQueries({ queryKey: ["admin", "products"] }); },
    onError: (e: Error) => toast.error(adminErrorMessage(e)),
  });

  if (editing) {
    const f = editing.form;
    const set = <K extends keyof Form>(k: K, v: Form[K]) => setEditing({ ...editing, form: { ...f, [k]: v } });
    const text = (k: keyof Form, label: string, props: React.ComponentProps<typeof Input> = {}) => (
      <div className="space-y-1.5"><Label htmlFor={k}>{label}</Label><Input id={k} value={f[k] as string} onChange={(e) => set(k, e.target.value as never)} {...props} /></div>
    );
    return (
      <form className="space-y-4 rounded-2xl border bg-card p-6" onSubmit={(e) => { e.preventDefault(); save.mutate(editing); }}>
        <h2 className="font-display text-xl font-semibold">{editing.id ? "Edit product" : "New product"}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("name", "Name *")}
          {text("slug", "Web address (auto if blank)", { placeholder: slugify(f.name) })}
          {text("sku", "SKU")}
          {text("brand", "Brand")}
          <div className="space-y-1.5">
            <Label htmlFor="category_id">Category</Label>
            <select id="category_id" value={f.category_id} onChange={(e) => set("category_id", e.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="">— None —</option>
              {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="status">Status</Label>
            <select id="status" value={f.status} onChange={(e) => set("status", e.target.value as Status)} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="draft">Draft (hidden)</option><option value="active">Active (in shop)</option><option value="archived">Archived</option>
            </select>
          </div>
          {text("price", "Price (GH₵) *", { type: "number", min: 0, step: "0.01" })}
          {text("sale_price", "Sale price (GH₵)", { type: "number", min: 0, step: "0.01" })}
          {text("stock_quantity", "Stock quantity *", { type: "number", min: 0, step: 1 })}
        </div>
        <div className="space-y-1.5"><Label htmlFor="description">Description</Label><Textarea id="description" rows={4} value={f.description} onChange={(e) => set("description", e.target.value)} /></div>
        <div className="space-y-3">
          <Label>Product images</Label>
          <ProductImageUpload
            urls={f.images}
            onChange={(urls) => set("images", urls)}
            disabled={save.isPending}
          />
          <div className="space-y-1.5 pt-2">
            <Label htmlFor="images" className="text-[10px] uppercase tracking-wider text-muted-foreground">Manual image links (optional, comma-separated)</Label>
            <Textarea 
                id="images" 
                rows={2} 
                value={f.images.join(", ")} 
                onChange={(e) => set("images", e.target.value.split(",").map(s => s.trim()).filter(Boolean))} 
                placeholder="https://…, https://…" 
                className="text-xs" 
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_featured} onChange={(e) => set("is_featured", e.target.checked)} />Featured</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_flash_deal} onChange={(e) => set("is_flash_deal", e.target.checked)} />Flash deal</label>
          {f.is_flash_deal && <div className="flex items-center gap-2"><Label htmlFor="flash">Ends</Label><Input id="flash" type="datetime-local" value={f.flash_deal_ends_at} onChange={(e) => set("flash_deal_ends_at", e.target.value)} className="w-auto" /></div>}
        </div>
        <div className="flex gap-3">
          <Button type="submit" disabled={save.isPending}>{save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save product</Button>
          <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
        </div>
      </form>
    );
  }

  const q = search.toLowerCase();
  const list = (products.data ?? []).filter((p) => !q || p.name.toLowerCase().includes(q) || (p.sku ?? "").toLowerCase().includes(q));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-3">
        <Input placeholder="Search name or SKU" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
        <Button onClick={() => setEditing({ id: null, form: empty })}><Plus className="mr-2 h-4 w-4" />Add product</Button>
      </div>
      {products.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-muted" />}
      {products.isError && <p role="alert" className="text-sm text-destructive">Could not load products.</p>}
      {products.data && list.length === 0 && <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">No products yet. Add your first one.</p>}
      {list.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left"><tr><th className="p-3">Product</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3">Status</th><th className="p-3" /></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="p-3"><div className="font-medium">{p.name}</div><div className="text-xs text-muted-foreground">{p.sku ?? p.slug}</div></td>
                  <td className="p-3">{p.sale_price != null ? <><b>{formatGHS(Number(p.sale_price))}</b> <s className="text-xs text-muted-foreground">{formatGHS(Number(p.price))}</s></> : formatGHS(Number(p.price))}</td>
                  <td className={`p-3 ${p.stock_quantity <= 3 ? "font-semibold text-destructive" : ""}`}>{p.stock_quantity}</td>
                  <td className="p-3 capitalize">{p.status}</td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <Button size="icon" variant="ghost" aria-label={`Edit ${p.name}`} onClick={() => setEditing({ id: p.id, form: toForm(p) })}><Pencil className="h-4 w-4" /></Button>
                    {p.status !== "archived" && <Button size="icon" variant="ghost" aria-label={`Archive ${p.name}`} onClick={() => confirm(`Archive ${p.name}?`) && remove.mutate(p.id)}><Trash2 className="h-4 w-4" /></Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
