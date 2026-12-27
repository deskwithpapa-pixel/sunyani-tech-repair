import { useMemo, useState } from "react";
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
import { Switch } from "@/components/ui/switch";

type Product = Database["public"]["Tables"]["products"]["Row"];
type Status = Database["public"]["Enums"]["product_status"];
type ListingFilter = "" | "preorder" | "originals";

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const empty = { name: "", slug: "", sku: "", category_id: "", brand: "", description: "", price: "", sale_price: "", stock_quantity: "0", images: [] as string[], status: "draft" as Status, is_featured: false, is_flash_deal: false, is_preorder: false, is_original: false, flash_deal_ends_at: "", fulfilment_type: "own_stock" as "own_stock" | "supplier", supplier_name: "", supplier_phone: "", cost_price: "" };
type Form = typeof empty;

const toForm = (p: Product): Form => ({
  name: p.name, slug: p.slug, sku: p.sku ?? "", category_id: p.category_id ?? "", brand: p.brand ?? "", description: p.description ?? "",
  price: String(p.price), sale_price: p.sale_price == null ? "" : String(p.sale_price), stock_quantity: String(p.stock_quantity),
  images: (p.images ?? []) as string[], status: p.status, is_featured: p.is_featured, is_flash_deal: p.is_flash_deal,
  is_preorder: p.is_preorder, is_original: p.is_original,
  flash_deal_ends_at: p.flash_deal_ends_at ? p.flash_deal_ends_at.slice(0, 16) : "",
  fulfilment_type: p.fulfilment_type === "supplier" ? "supplier" : "own_stock",
  supplier_name: "", supplier_phone: "", cost_price: "",
});

export function AdminProducts() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<{ id: string | null; form: Form } | null>(null);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [listingFilter, setListingFilter] = useState<ListingFilter>("");

  const products = useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const openEdit = async (p: Product) => {
    const form = toForm(p);
    if (p.fulfilment_type === "supplier") {
      const { data } = await supabase.from("product_suppliers").select("supplier_name, supplier_phone, cost_price").eq("product_id", p.id).maybeSingle();
      if (data) {
        form.supplier_name = data.supplier_name ?? "";
        form.supplier_phone = data.supplier_phone ?? "";
        form.cost_price = data.cost_price == null ? "" : String(data.cost_price);
      }
    }
    setEditing({ id: p.id, form });
  };
  const categories = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("id, name, slug").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const filteredByCategory = useMemo(() => {
    if (!categoryFilter) return products.data ?? [];
    return (products.data ?? []).filter((p) => p.category_id === categoryFilter);
  }, [products.data, categoryFilter]);

  const save = useMutation({
    mutationFn: async ({ id, form }: { id: string | null; form: Form }) => {
      const price = Number(form.price);
      const sale = form.sale_price.trim() ? Number(form.sale_price) : null;
      const stock = Number.parseInt(form.stock_quantity, 10);
      if (!form.name.trim()) throw new Error("Name is required");
      if (!Number.isFinite(price) || price < 0) throw new Error("Enter a valid price");
      if (sale !== null && (!Number.isFinite(sale) || sale < 0 || sale >= price)) throw new Error("Sale price must be lower than the price");
      if (!Number.isInteger(stock) || stock < 0) throw new Error("Enter a valid stock quantity");
      const isSupplier = form.fulfilment_type === "supplier";
      const cost = form.cost_price.trim() ? Number(form.cost_price) : null;
      if (isSupplier) {
        if (!form.supplier_name.trim()) throw new Error("Enter the supplier name");
        if (cost === null || !Number.isFinite(cost) || cost < 0) throw new Error("Enter the price you pay the supplier");
      }
      const row = {
        name: form.name.trim(), slug: slugify(form.slug || form.name), sku: form.sku.trim() || null,
        category_id: form.category_id || null, brand: form.brand.trim() || null,         description: form.description.trim() || null,
        price, sale_price: sale, stock_quantity: stock,
        images: form.images,
        status: form.status, is_featured: form.is_featured, is_flash_deal: form.is_flash_deal,
        is_preorder: form.is_preorder, is_original: form.is_original,
        fulfilment_type: form.fulfilment_type,
        flash_deal_ends_at: form.is_flash_deal && form.flash_deal_ends_at ? new Date(form.flash_deal_ends_at).toISOString() : null,
      };
      let productId = id;
      if (id) {
        const { error } = await supabase.from("products").update(row).eq("id", id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("products").insert({ ...row, specifications: {} }).select("id").single();
        if (error) throw error;
        productId = data.id;
      }
      if (isSupplier && productId) {
        const { error } = await supabase.from("product_suppliers").upsert({
          product_id: productId,
          supplier_name: form.supplier_name.trim(),
          supplier_phone: form.supplier_phone.trim() || null,
          cost_price: cost,
        });
        if (error) throw error;
      }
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

  const bulkDelete = useMutation({
    mutationFn: async (ids: string[]) => {
      if (ids.length === 0) throw new Error("No products selected");
      const { error } = await supabase.from("products").delete().in("id", ids);
      if (error) throw error;
    },
    onSuccess: (_, ids) => {
      toast.success(`${ids.length} product${ids.length === 1 ? "" : "s"} deleted`);
      setSelectedIds([]);
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (e: Error) => toast.error(adminErrorMessage(e)),
  });

  const categoryBulkDelete = useMutation({
    mutationFn: async ({ categoryId, categoryName }: { categoryId: string; categoryName: string }) => {
      const { error } = await supabase.from("products").delete().eq("category_id", categoryId);
      if (error) throw error;
      return categoryName;
    },
    onSuccess: (categoryName, vars) => {
      toast.success(`All products in ${categoryName} deleted`);
      setSelectedIds([]);
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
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
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="fulfilment_type">Who fulfils this product?</Label>
            <select id="fulfilment_type" value={f.fulfilment_type} onChange={(e) => set("fulfilment_type", e.target.value as Form["fulfilment_type"])} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="own_stock">We hold the stock (stock quantity is used)</option>
              <option value="supplier">A supplier fulfils it (no stock needed)</option>
            </select>
          </div>
        </div>
        {f.fulfilment_type === "supplier" && (
          <div className="space-y-3 rounded-xl border border-dashed p-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Private: customers never see the supplier or your cost price. Customers order and pay on iAURA, and each order creates a supplier job under Orders.
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              {text("supplier_name", "Supplier name *")}
              {text("supplier_phone", "Supplier phone / WhatsApp")}
              {text("cost_price", "Price you pay the supplier (GH₵) *", { type: "number", min: 0, step: "0.01" })}
            </div>
            {f.cost_price.trim() && Number.isFinite(Number(f.cost_price)) && Number.isFinite(Number(f.sale_price.trim() || f.price)) && (
              <p className="text-sm">
                Your margin per item: <strong>{formatGHS(Number(f.sale_price.trim() || f.price) - Number(f.cost_price))}</strong>
              </p>
            )}
          </div>
        )}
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
          <div className="flex items-center gap-2">
            <Switch id="is_preorder" checked={f.is_preorder} onCheckedChange={(checked) => set("is_preorder", checked)} />
            <Label htmlFor="is_preorder">Pre-order item</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="is_original" checked={f.is_original} onCheckedChange={(checked) => set("is_original", checked)} />
            <Label htmlFor="is_original">Original (shows the Original tag)</Label>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Pre-order items show on the Pre-order page with a Pre-order tag. Original items show on
          the Originals page and carry an Original tag. Leave both off for a normal product.
        </p>
        <div className="flex gap-3">
          <Button type="submit" disabled={save.isPending}>{save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save product</Button>
          <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
        </div>
      </form>
    );
  }

  const q = search.toLowerCase();
  const list = filteredByCategory.filter((p) => {
    if (listingFilter === "preorder" && !p.is_preorder) return false;
    if (listingFilter === "originals" && !p.is_original) return false;
    return !q || p.name.toLowerCase().includes(q) || (p.sku ?? "").toLowerCase().includes(q);
  });
  const selectedInList = list.filter((p) => selectedIds.includes(p.id));
  const allSelected = list.length > 0 && selectedInList.length === list.length;
  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !list.some((p) => p.id === id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...list.map((p) => p.id)])));
    }
  };
  const toggleOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const selectedCategory = categories.data?.find((c) => c.id === categoryFilter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Input placeholder="Search name or SKU" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setSelectedIds([]);
            }}
            className="h-10 rounded-md border bg-background px-3 text-sm"
          >
            <option value="">All categories</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={listingFilter}
            onChange={(e) => {
              setListingFilter(e.target.value as ListingFilter);
              setSelectedIds([]);
            }}
            aria-label="Filter by listing type"
            className="h-10 rounded-md border bg-background px-3 text-sm"
          >
            <option value="">All listings</option>
            <option value="preorder">Pre-Order only</option>
            <option value="originals">Originals only</option>
          </select>
          {categoryFilter && selectedCategory ? (
            <Button
              variant="destructive"
              size="sm"
              disabled={categoryBulkDelete.isPending || filteredByCategory.length === 0}
              onClick={() => {
                if (confirm(`Are you sure you want to delete all ${filteredByCategory.length} products in ${selectedCategory.name}?`)) {
                  categoryBulkDelete.mutate({ categoryId: categoryFilter, categoryName: selectedCategory.name });
                }
              }}
            >
              {categoryBulkDelete.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
              Delete All {selectedCategory.name} Products
            </Button>
          ) : null}
        </div>
        <Button onClick={() => setEditing({ id: null, form: empty })}><Plus className="mr-2 h-4 w-4" />Add product</Button>
      </div>
      {products.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-muted" />}
      {products.isError && <p role="alert" className="text-sm text-destructive">Could not load products.</p>}
      {products.data && list.length === 0 && <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">No products found.</p>}
      {list.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left"><tr>
              <th className="p-3 w-10">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all products" />
              </th>
              <th className="p-3">Product</th>
              <th className="p-3">Price</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Status</th>
              <th className="p-3" />
            </tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="p-3">
                    <input type="checkbox" checked={selectedIds.includes(p.id)} onChange={() => toggleOne(p.id)} aria-label={`Select ${p.name}`} />
                  </td>
                  <td className="p-3">
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-muted-foreground">{p.sku ?? p.slug}</div>
                    {p.is_preorder || p.is_original ? (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {p.is_preorder ? (
                          <span className="rounded-sm bg-indigo-950 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-200">
                            Pre-Order
                          </span>
                        ) : null}
                        {p.is_original ? (
                          <span className="rounded-sm bg-amber-300 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-950">
                            Originals
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </td>
                  <td className="p-3">{p.sale_price != null ? <><b>{formatGHS(Number(p.sale_price))}</b> <s className="text-xs text-muted-foreground">{formatGHS(Number(p.price))}</s></> : formatGHS(Number(p.price))}</td>
                  <td className={`p-3 ${p.fulfilment_type !== "supplier" && p.stock_quantity <= 3 ? "font-semibold text-destructive" : ""}`}>{p.fulfilment_type === "supplier" ? "Supplier" : p.stock_quantity}</td>
                  <td className="p-3 capitalize">{p.status}</td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <Button size="icon" variant="ghost" aria-label={`Edit ${p.name}`} onClick={() => void openEdit(p)}><Pencil className="h-4 w-4" /></Button>
                    {p.status !== "archived" && <Button size="icon" variant="ghost" aria-label={`Archive ${p.name}`} onClick={() => confirm(`Archive ${p.name}?`) && remove.mutate(p.id)}><Trash2 className="h-4 w-4" /></Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border bg-card px-4 py-2 shadow-lg flex items-center gap-3">
          <span className="text-sm">{selectedIds.length} selected</span>
          <Button
            size="sm"
            variant="destructive"
            disabled={bulkDelete.isPending}
            onClick={() => {
              if (confirm(`Are you sure you want to delete ${selectedIds.length} selected product${selectedIds.length === 1 ? "" : "s"}?`)) {
                bulkDelete.mutate(selectedIds);
              }
            }}
          >
            {bulkDelete.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
            Delete Selected ({selectedIds.length})
          </Button>
        </div>
      )}
    </div>
  );
}
