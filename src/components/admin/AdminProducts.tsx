import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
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

export function AdminProducts({ startNew = false }: { startNew?: boolean } = {}) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<{ id: string | null; form: Form } | null>(startNew ? { id: null, form: empty } : null);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [listingFilter, setListingFilter] = useState<ListingFilter>("");
  const [newCategory, setNewCategory] = useState<string | null>(null);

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

  // Create a category without leaving the product form, then pick it for this product.
  const addCategory = useMutation({
    mutationFn: async (rawName: string) => {
      const name = rawName.trim().slice(0, 60);
      if (!name) throw new Error("Type the new category name");
      const slug = slugify(name);
      const existing = categories.data?.find((c) => c.slug === slug || c.name.trim().toLowerCase() === name.toLowerCase());
      if (existing) return existing.id;
      const { data, error } = await supabase
        .from("categories")
        .insert({ name, slug, sort_order: (categories.data?.length ?? 0) + 1 })
        .select("id")
        .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: async (id) => {
      await qc.invalidateQueries({ queryKey: ["admin", "categories"] });
      qc.invalidateQueries({ queryKey: ["categories"] });
      setEditing((cur) => (cur ? { ...cur, form: { ...cur.form, category_id: id } } : cur));
      setNewCategory(null);
      toast.success("Category ready and selected");
    },
    onError: (e: Error) => toast.error(adminErrorMessage(e)),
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

  const quick = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Pick<Product, "price" | "stock_quantity" | "status">> }) => {
      const { error } = await supabase.from("products").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Updated");
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (e: Error) => toast.error(adminErrorMessage(e)),
  });

  const duplicate = async (p: Product) => {
    const form = toForm(p);
    form.name = `${p.name} (copy)`;
    form.slug = "";
    form.sku = "";
    form.status = "draft";
    if (p.fulfilment_type === "supplier") {
      const { data } = await supabase.from("product_suppliers").select("supplier_name, supplier_phone, cost_price").eq("product_id", p.id).maybeSingle();
      if (data) {
        form.supplier_name = data.supplier_name ?? "";
        form.supplier_phone = data.supplier_phone ?? "";
        form.cost_price = data.cost_price == null ? "" : String(data.cost_price);
      }
    }
    setEditing({ id: null, form });
  };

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
    const isNew = editing.id === null;
    const isSupplier = f.fulfilment_type === "supplier";
    const submitWith = (status: Status) => {
      if (status === "active" && f.images.length === 0 && !confirm("This product has no photo yet. Publish it anyway?")) return;
      save.mutate({ id: editing.id, form: { ...f, status } });
    };
    const section = (n: number, title: string, hint?: string) => (
      <div className="flex items-start gap-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{n}</span>
        <div>
          <h3 className="font-semibold leading-7">{title}</h3>
          {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        </div>
      </div>
    );
    const choice = (value: Form["fulfilment_type"], title: string, sub: string) => (
      <button
        type="button"
        onClick={() => set("fulfilment_type", value)}
        aria-pressed={f.fulfilment_type === value}
        className={`rounded-xl border p-3 text-left transition-colors ${f.fulfilment_type === value ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "hover:bg-muted/50"}`}
      >
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-muted-foreground">{sub}</span>
      </button>
    );
    return (
      <form className="mx-auto max-w-3xl space-y-8 pb-40 lg:pb-28" onSubmit={(e) => { e.preventDefault(); submitWith(isNew ? "draft" : f.status); }}>
        <div>
          <h2 className="font-display text-2xl font-bold">{isNew ? "Add a product" : "Edit product"}</h2>
          <p className="text-sm text-muted-foreground">
            {isNew ? "Three quick steps. Everything else is optional and tucked under “More options”." : f.name}
          </p>
        </div>

        <section className="space-y-3 rounded-2xl border bg-card p-4 sm:p-6">
          {section(1, "Add photos", "The first photo is the main one shown in the shop. You can add several at once.")}
          <ProductImageUpload urls={f.images} onChange={(urls) => set("images", urls)} disabled={save.isPending} />
        </section>

        <section className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6">
          {section(2, "The basics")}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">{text("name", "Product name *", { placeholder: "e.g. Oraimo FreePods 4", autoFocus: isNew })}</div>
            {text("price", "Price (GH₵) *", { type: "number", inputMode: "decimal", min: 0, step: "0.01" })}
            <div className="space-y-1.5">
              <Label htmlFor="category_id">Category</Label>
              <select
                id="category_id"
                value={newCategory !== null ? "__new__" : f.category_id}
                onChange={(e) => {
                  if (e.target.value === "__new__") setNewCategory("");
                  else { setNewCategory(null); set("category_id", e.target.value); }
                }}
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">Choose a category</option>
                {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                <option value="__new__">+ Create a new category…</option>
              </select>
            </div>
            {newCategory !== null && (
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="new_category">New category name</Label>
                <div className="flex gap-2">
                  <Input
                    id="new_category"
                    autoFocus
                    value={newCategory}
                    maxLength={60}
                    placeholder="e.g. Home & Kitchen"
                    onChange={(e) => setNewCategory(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCategory.mutate(newCategory); } }}
                  />
                  <Button type="button" disabled={addCategory.isPending} onClick={() => addCategory.mutate(newCategory)}>
                    {addCategory.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Add
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setNewCategory(null)}>Cancel</Button>
                </div>
                <p className="text-xs text-muted-foreground">It appears in the shop menu as soon as it has a product. You can rename or reorder categories later under Categories.</p>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>How do you get it to the customer?</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {choice("own_stock", "I have it in stock", "You count the items you hold")}
              {choice("supplier", "A supplier delivers it", "No stock to count. Customers still order on iAura")}
            </div>
          </div>
          {!isSupplier && <div className="max-w-xs">{text("stock_quantity", "How many do you have? *", { type: "number", inputMode: "numeric", min: 0, step: 1 })}</div>}
          {isSupplier && (
            <div className="space-y-3 rounded-xl border border-dashed p-4">
              <p className="text-xs leading-relaxed text-muted-foreground">
                Private: customers never see the supplier or your cost price. Each order creates a supplier job under Orders.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                {text("supplier_name", "Supplier name *")}
                {text("supplier_phone", "Supplier phone / WhatsApp")}
                {text("cost_price", "You pay the supplier (GH₵) *", { type: "number", inputMode: "decimal", min: 0, step: "0.01" })}
              </div>
              {f.cost_price.trim() && Number.isFinite(Number(f.cost_price)) && Number.isFinite(Number(f.sale_price.trim() || f.price)) && (
                <p className="text-sm">
                  Your margin per item: <strong>{formatGHS(Number(f.sale_price.trim() || f.price) - Number(f.cost_price))}</strong>
                </p>
              )}
            </div>
          )}
        </section>

        <section className="space-y-3 rounded-2xl border bg-card p-4 sm:p-6">
          {section(3, "Describe it", "A few lines: what it is, what is in the box, warranty. Short is fine.")}
          <Textarea id="description" rows={4} value={f.description} onChange={(e) => set("description", e.target.value)} aria-label="Description" />
        </section>

        <details className="group rounded-2xl border bg-card">
          <summary className="cursor-pointer list-none p-4 font-semibold sm:p-6">
            More options <span className="text-xs font-normal text-muted-foreground">(sale price, brand, pre-order, Original tag, flash deal…)</span>
          </summary>
          <div className="space-y-5 border-t p-4 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {text("sale_price", "Sale price (GH₵), lower than the price", { type: "number", inputMode: "decimal", min: 0, step: "0.01" })}
              {text("brand", "Brand")}
              {text("sku", "Your own code (SKU)")}
              {text("slug", "Web address (made from the name if blank)", { placeholder: slugify(f.name) })}
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
              <div className="flex items-center gap-2">
                <Switch id="is_preorder" checked={f.is_preorder} onCheckedChange={(checked) => set("is_preorder", checked)} />
                <Label htmlFor="is_preorder">Pre-order item</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch id="is_original" checked={f.is_original} onCheckedChange={(checked) => set("is_original", checked)} />
                <Label htmlFor="is_original">Original (shows the Original tag)</Label>
              </div>
              <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_featured} onChange={(e) => set("is_featured", e.target.checked)} />Featured on the home page</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_flash_deal} onChange={(e) => set("is_flash_deal", e.target.checked)} />Flash deal</label>
              {f.is_flash_deal && <div className="flex items-center gap-2"><Label htmlFor="flash">Ends</Label><Input id="flash" type="datetime-local" value={f.flash_deal_ends_at} onChange={(e) => set("flash_deal_ends_at", e.target.value)} className="w-auto" /></div>}
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Pre-order items show on the Pre-order page. Original items show on the Originals page. Leave both off for a normal product.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="images" className="text-xs text-muted-foreground">Photo links from the internet (only if a photo is already hosted somewhere you own)</Label>
              <Textarea id="images" rows={2} value={f.images.join(", ")} onChange={(e) => set("images", e.target.value.split(",").map((x) => x.trim()).filter(Boolean))} placeholder="https://…, https://…" className="text-xs" />
            </div>
          </div>
        </details>

        <div className="fixed inset-x-0 bottom-14 z-40 border-t bg-background/95 px-4 py-3 backdrop-blur lg:bottom-0">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2">
            {isNew ? (
              <>
                <Button type="button" disabled={save.isPending} onClick={() => submitWith("active")}>
                  {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Publish to shop
                </Button>
                <Button type="button" variant="outline" disabled={save.isPending} onClick={() => submitWith("draft")}>Save as draft</Button>
              </>
            ) : (
              <>
                <Button type="button" disabled={save.isPending} onClick={() => submitWith(f.status)}>
                  {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save changes
                </Button>
                {f.status === "active" ? (
                  <Button type="button" variant="outline" disabled={save.isPending} onClick={() => submitWith("draft")}>Hide from shop</Button>
                ) : (
                  <Button type="button" variant="outline" disabled={save.isPending} onClick={() => submitWith("active")}>Publish to shop</Button>
                )}
              </>
            )}
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
            <span className="ml-auto hidden text-xs text-muted-foreground sm:inline">
              {isNew ? "Drafts stay hidden from customers." : `Currently: ${f.status === "active" ? "visible in shop" : f.status}`}
            </span>
          </div>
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
      {products.data && list.length === 0 && (
        <div className="rounded-2xl border bg-card p-10 text-center">
          <p className="font-medium">{products.data.length === 0 ? "Your shop has no products yet." : "No products match this search."}</p>
          {products.data.length === 0 && (
            <>
              <p className="mt-1 text-sm text-muted-foreground">Add your first one in about a minute: photos, name, price, done.</p>
              <Button className="mt-4" onClick={() => setEditing({ id: null, form: empty })}><Plus className="mr-2 h-4 w-4" />Add your first product</Button>
            </>
          )}
        </div>
      )}
      {list.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left"><tr>
              <th className="p-3 w-10">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all products" />
              </th>
              <th className="p-3">Product</th>
              <th className="p-3">Price (GH₵)</th>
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
                  <td className="p-3">
                    <QuickNumber value={Number(p.price)} step="0.01" label={`Price of ${p.name} in cedis`} onSave={(n) => quick.mutate({ id: p.id, patch: { price: n } })} />
                    {p.sale_price != null ? <div className="px-2 text-xs text-muted-foreground">Sale: {formatGHS(Number(p.sale_price))}</div> : null}
                  </td>
                  <td className="p-3">
                    {p.fulfilment_type === "supplier" ? (
                      <span className="px-2 text-muted-foreground">Supplier</span>
                    ) : (
                      <QuickNumber value={p.stock_quantity} label={`Stock of ${p.name}`} onSave={(n) => quick.mutate({ id: p.id, patch: { stock_quantity: n } })} className={p.stock_quantity <= 3 ? "font-semibold text-destructive" : ""} />
                    )}
                  </td>
                  <td className="p-3">
                    {p.status === "archived" ? (
                      <span className="text-muted-foreground">Archived</span>
                    ) : (
                      <label className="flex items-center gap-2 text-xs">
                        <Switch
                          checked={p.status === "active"}
                          onCheckedChange={(on) => quick.mutate({ id: p.id, patch: { status: on ? "active" : "draft" } })}
                          aria-label={`Show ${p.name} in the shop`}
                        />
                        {p.status === "active" ? "In shop" : "Hidden"}
                      </label>
                    )}
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <Button size="icon" variant="ghost" aria-label={`Edit ${p.name}`} onClick={() => void openEdit(p)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" aria-label={`Duplicate ${p.name}`} title="Duplicate" onClick={() => void duplicate(p)}><Copy className="h-4 w-4" /></Button>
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

/** A small number box inside the list: type a new value, then tap away or press Enter to save it. */
function QuickNumber({ value, label, step, onSave, className = "" }: { value: number; label: string; step?: string; onSave: (n: number) => void; className?: string }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = () => {
    const n = Number(text);
    if (text.trim() === "" || !Number.isFinite(n) || n < 0) {
      setText(String(value));
      return;
    }
    if (n !== value) onSave(n);
  };
  return (
    <input
      type="number"
      inputMode="decimal"
      min={0}
      step={step ?? "1"}
      value={text}
      aria-label={label}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
      className={`h-8 w-24 rounded-md border border-transparent bg-transparent px-2 text-sm hover:border-input focus:border-primary focus:bg-background focus:outline-none ${className}`}
    />
  );
}
