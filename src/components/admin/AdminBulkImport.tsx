import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { adminErrorMessage } from "@/lib/permissions";
import { formatGHS } from "@/lib/site";
import {
  BULK_CATEGORIES,
  CSV_TEMPLATE,
  parseCatalogText,
  type BulkCategory,
  type BulkProduct,
} from "@/lib/bulk-import";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const CHUNK_SIZE = 20;

/** Fields of an already-saved product that the preview compares against. */
type ExistingProduct = {
  slug: string;
  name: string;
  price: number;
  stock_quantity: number;
  status: string;
};

type LookupState = "idle" | "loading" | "ready" | "error";

type ImportSummary = {
  imported: number;
  created: number;
  updated: number;
  categories: number;
  preorders: number;
  skipped: number;
};

export function AdminBulkImport() {
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [rawText, setRawText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  const parsed = useMemo(() => parseCatalogText(rawText), [rawText]);
  const ready = useMemo(
    () => parsed.products.filter((product) => product.errors.length === 0),
    [parsed.products],
  );
  const invalidCount = parsed.products.length - ready.length;
  const previewRows = parsed.products.slice(0, 100);

  // Look up which slugs already exist so the preview can show New vs Update.
  // Import stays disabled until this lookup succeeds, so a failed lookup can never
  // cause an unreviewed overwrite.
  const [existing, setExisting] = useState<Map<string, ExistingProduct>>(new Map());
  const [lookup, setLookup] = useState<LookupState>("idle");
  const readySlugKey = useMemo(() => ready.map((product) => product.slug).join("\n"), [ready]);

  useEffect(() => {
    const slugs = readySlugKey ? readySlugKey.split("\n") : [];
    if (slugs.length === 0) {
      setExisting(new Map());
      setLookup("idle");
      return;
    }
    let cancelled = false;
    setLookup("loading");
    void (async () => {
      try {
        const found = new Map<string, ExistingProduct>();
        for (let index = 0; index < slugs.length; index += 100) {
          const { data, error } = await supabase
            .from("products")
            .select("slug, name, price, stock_quantity, status")
            .in("slug", slugs.slice(index, index + 100));
          if (error) throw error;
          for (const row of data ?? []) {
            found.set(String(row.slug), {
              slug: String(row.slug),
              name: String(row.name),
              price: Number(row.price),
              stock_quantity: Number(row.stock_quantity),
              status: String(row.status),
            });
          }
        }
        if (cancelled) return;
        setExisting(found);
        setLookup("ready");
      } catch {
        if (cancelled) return;
        setExisting(new Map());
        setLookup("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [readySlugKey]);

  const updateCount = ready.filter((product) => existing.has(product.slug)).length;
  const newCount = ready.length - updateCount;

  async function readFile(file: File | undefined) {
    if (!file) return;
    if (!/\.(csv|json)$/i.test(file.name)) {
      toast.error("Please choose a .csv or .json file.");
      return;
    }
    const text = await file.text();
    setRawText(text);
    setFileName(file.name);
    setSummary(null);
    setProgress(0);
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    void readFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void readFile(event.dataTransfer.files?.[0]);
  }

  function downloadTemplate() {
    const blob = new Blob([CSV_TEMPLATE], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "iaura-bulk-product-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function reset() {
    setRawText("");
    setFileName(null);
    setSummary(null);
    setProgress(0);
  }

  async function runImport() {
    if (ready.length === 0) return;
    setImporting(true);
    setSummary(null);
    setProgress(5);

    try {
      const categoryDefs = new Map<string, BulkCategory>();
      for (const product of ready) {
        const definition: BulkCategory = BULK_CATEGORIES[product.categorySlug] ?? {
          slug: product.categorySlug,
          name: product.categoryName,
          description: "",
          sortOrder: 100,
        };
        categoryDefs.set(definition.slug, definition);
      }

      // Categories: only create the ones that are missing. Existing categories are left
      // exactly as they are (no renaming, no re-activating).
      const neededSlugs = [...categoryDefs.keys()];
      const { data: presentCategories, error: presentError } = await supabase
        .from("categories")
        .select("slug")
        .in("slug", neededSlugs);
      if (presentError) throw presentError;
      const presentSlugs = new Set((presentCategories ?? []).map((row) => String(row.slug)));
      const missingCategories = [...categoryDefs.values()]
        .filter((category) => !presentSlugs.has(category.slug))
        .map((category) => ({
          slug: category.slug,
          name: category.name,
          description: category.description,
          sort_order: category.sortOrder,
          is_active: true,
        }));
      if (missingCategories.length > 0) {
        const { error: categoryError } = await supabase
          .from("categories")
          .insert(missingCategories);
        if (categoryError) throw categoryError;
      }
      setProgress(20);

      const { data: categoryRows, error: categoriesError } = await supabase
        .from("categories")
        .select("id, slug");
      if (categoriesError) throw categoriesError;
      const categoryIds = new Map<string, string>();
      for (const category of categoryRows ?? []) {
        categoryIds.set(String(category.slug), String(category.id));
      }

      const prepared = ready.map((product) => {
        const categoryId = categoryIds.get(product.categorySlug);
        if (!categoryId) {
          throw new Error(`Category "${product.categoryName}" could not be found.`);
        }
        return { slug: product.slug, isNew: !existing.has(product.slug), product, categoryId };
      });
      setProgress(30);

      let saved = 0;
      let created = 0;
      let updated = 0;
      const total = prepared.length;
      for (let index = 0; index < total; index += CHUNK_SIZE) {
        const chunk = prepared.slice(index, index + CHUNK_SIZE);
        const batchNumber = Math.floor(index / CHUNK_SIZE) + 1;
        try {
          const newRows = chunk
            .filter((item) => item.isNew)
            .map((item) => toNewProductRow(item.product, item.categoryId));
          if (newRows.length > 0) {
            const { error } = await supabase.from("products").insert(newRows);
            if (error) throw error;
            created += newRows.length;
          }
          for (const item of chunk.filter((entry) => !entry.isNew)) {
            const { error } = await supabase
              .from("products")
              .update(toUpdateProductPatch(item.product, item.categoryId))
              .eq("slug", item.slug);
            if (error) throw error;
            updated += 1;
          }
        } catch (error) {
          const detail = error instanceof Error ? error.message : adminErrorMessage(error);
          throw new Error(
            `Batch ${batchNumber} failed: ${detail}. Not a full import: ${created} new and ${updated} updated products were saved before this failure, ` +
              `${total - created - updated} were not confirmed. It is safe to re-run: saved rows will show as Update and keep their stock and status.`,
          );
        }
        saved = created + updated;
        const ratio = saved / total;
        setProgress(30 + Math.round(ratio * 70));
      }

      setProgress(100);
      const result: ImportSummary = {
        imported: saved,
        created,
        updated,
        categories: categoryDefs.size,
        preorders: ready.filter((product) => product.isPreorder).length,
        skipped: invalidCount,
      };
      setSummary(result);
      toast.success(`Import finished: ${created} new, ${updated} updated.`);

      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      qc.invalidateQueries({ queryKey: ["categories"] });
      qc.invalidateQueries({ queryKey: ["admin", "categories"] });
    } catch (error) {
      toast.error(adminErrorMessage(error));
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Bulk product import</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Upload or paste a CSV/JSON catalog to create or update products in one batch. Rows are
            matched by slug, so re-importing a file updates existing products instead of duplicating
            them.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={downloadTemplate}>
          <Download className="mr-2 h-4 w-4" />
          Download CSV Template
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">1. Upload a file</CardTitle>
            <CardDescription>CSV or JSON, up to a few thousand rows.</CardDescription>
          </CardHeader>
          <CardContent>
            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") inputRef.current?.click();
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                dragging
                  ? "border-primary bg-primary/5"
                  : "border-border bg-muted/30 hover:border-primary/60"
              }`}
            >
              <span className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
                <CloudUpload className="size-6" />
              </span>
              <div>
                <p className="text-sm font-semibold">Drag &amp; drop your catalog here</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  or click to browse for a .csv or .json file
                </p>
              </div>
              {fileName ? (
                <Badge variant="secondary" className="gap-1.5">
                  <FileText className="size-3.5" />
                  {fileName}
                </Badge>
              ) : null}
            </div>
            <Input
              ref={inputRef}
              type="file"
              accept=".csv,.json,text/csv,application/json"
              className="hidden"
              onChange={onFileChange}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">2. Or paste rows</CardTitle>
            <CardDescription>
              Comma-separated values with a header row, or a JSON array.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Label htmlFor="bulk-paste" className="sr-only">
              Paste CSV or JSON
            </Label>
            <Textarea
              id="bulk-paste"
              value={rawText}
              onChange={(event) => {
                setRawText(event.target.value);
                setFileName(null);
                setSummary(null);
                setProgress(0);
              }}
              rows={8}
              spellCheck={false}
              placeholder={
                "title,slug,category,sub_category,brand,price_ghs,stock_quantity,is_preorder,estimated_delivery,description,image_url\nProduct name,product-slug,Smartphones,Smartphones,Brand,0.00,0,false,,Short description,https://..."
              }
              className="font-mono text-xs"
            />
            {rawText ? (
              <Button type="button" size="sm" variant="ghost" onClick={reset}>
                <X className="mr-1.5 h-3.5 w-3.5" />
                Clear
              </Button>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {parsed.errors.length > 0 ? (
        <div
          role="alert"
          className="space-y-1 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          <p className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4" />
            {parsed.errors.length === 1
              ? "1 problem found"
              : `${parsed.errors.length} problems found`}
          </p>
          <ul className="list-disc space-y-0.5 pl-6">
            {parsed.errors.slice(0, 12).map((error) => (
              <li key={error}>{error}</li>
            ))}
            {parsed.errors.length > 12 ? <li>...and {parsed.errors.length - 12} more</li> : null}
          </ul>
        </div>
      ) : null}

      {parsed.products.length > 0 ? (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileSpreadsheet className="h-4 w-4" />
                Preview
              </CardTitle>
              <CardDescription>
                {ready.length} ready to import
                {invalidCount > 0 ? `, ${invalidCount} need attention` : ""}
                {parsed.format ? ` · detected ${parsed.format.toUpperCase()}` : ""}
              </CardDescription>
              {lookup === "error" ? (
                <p className="mt-1 text-xs text-destructive">
                  Could not check existing products, so import is disabled to avoid overwriting
                  anything by mistake. Edit the text or reload the page to try again.
                </p>
              ) : null}
              {updateCount > 0 ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {updateCount} row(s) match existing products. For those, only name, category,
                  brand, price and pre-order flag are updated (description and image only if
                  provided). Stock and visibility status are never changed by an import.
                </p>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              {ready.length > 0 ? (
                <Button
                  type="button"
                  onClick={() => void runImport()}
                  disabled={importing || lookup !== "ready"}
                >
                  {importing ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="mr-2 h-4 w-4" />
                  )}
                  {importing
                    ? "Importing..."
                    : lookup === "loading"
                      ? "Checking existing products..."
                      : lookup === "error"
                        ? "Check failed"
                        : `Import ${ready.length} (${newCount} new, ${updateCount} update)`}
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {importing || progress > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{importing ? "Writing to the database..." : "Import progress"}</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} />
              </div>
            ) : null}

            <div className="max-h-[28rem] overflow-auto rounded-lg border">
              <Table>
                <TableHeader className="sticky top-0 bg-muted/80 backdrop-blur">
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewRows.map((product, index) => (
                    <PreviewRow
                      key={`${product.slug}-${index}`}
                      product={product}
                      index={index}
                      existing={existing.get(product.slug)}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
            {parsed.products.length > previewRows.length ? (
              <p className="text-xs text-muted-foreground">
                Showing the first {previewRows.length} of {parsed.products.length} rows. All valid
                rows will be imported.
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {summary ? (
        <Card className="border-emerald-500/40 bg-emerald-500/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
              Import finished: {summary.created} new, {summary.updated} updated
            </CardTitle>
            <CardDescription>
              {summary.categories} categories checked
              {summary.preorders > 0 ? `, ${summary.preorders} flagged for pre-order` : ""}
              {summary.skipped > 0 ? `, ${summary.skipped} invalid rows skipped` : ""}.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={reset}>
              Import another batch
            </Button>
            <Button type="button" variant="ghost" onClick={downloadTemplate}>
              <Download className="mr-2 h-4 w-4" />
              Download CSV Template
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex items-start gap-2 rounded-xl border bg-muted/30 p-4 text-xs text-muted-foreground">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p>
          Sub-categories such as Smartwatches, Power Banks, Audio and Monitors map automatically to
          their storefront filters. New products are created as active and appear in the shop
          immediately. Existing products (matched by slug) keep their stock and visibility status.
        </p>
      </div>
    </div>
  );
}

function PreviewRow({
  product,
  index,
  existing,
}: {
  product: BulkProduct;
  index: number;
  existing: ExistingProduct | undefined;
}) {
  const valid = product.errors.length === 0;
  return (
    <>
      <TableRow className={valid ? undefined : "bg-destructive/5"}>
        <TableCell className="text-xs text-muted-foreground">{index + 1}</TableCell>
        <TableCell>
          <p className="font-medium">{product.title || "Untitled product"}</p>
          <p className="text-xs text-muted-foreground">{product.slug || "—"}</p>
          {!valid ? (
            <p className="mt-1 text-xs text-destructive">{product.errors.join(" · ")}</p>
          ) : null}
        </TableCell>
        <TableCell>
          <p>
            {product.categoryName}
            {product.categoryAuto ? " (auto)" : ""}
          </p>
          {product.subCategory ? (
            <p className="text-xs text-muted-foreground">{product.subCategory}</p>
          ) : null}
        </TableCell>
        <TableCell className="text-right tabular-nums">{formatGHS(product.priceGhs)}</TableCell>
        <TableCell className="text-right tabular-nums">{product.stockQuantity}</TableCell>
        <TableCell className="text-xs">
          {!valid ? (
            "—"
          ) : existing ? (
            <>
              <Badge variant="outline">Update</Badge>
              <p className="mt-1 text-muted-foreground">
                {existing.price === product.priceGhs
                  ? `Price unchanged (${formatGHS(existing.price)})`
                  : `Price ${formatGHS(existing.price)} → ${formatGHS(product.priceGhs)}`}
              </p>
              <p className="text-muted-foreground">
                Stock kept at {existing.stock_quantity}; status kept ({existing.status})
              </p>
            </>
          ) : (
            <Badge variant="secondary">New</Badge>
          )}
        </TableCell>
        <TableCell>
          <Badge variant={valid ? "secondary" : "destructive"}>
            {valid ? "Ready" : "Needs fix"}
          </Badge>
        </TableCell>
      </TableRow>
    </>
  );
}

/** Full row for a brand-new product. Stock and status are only set here, at creation. */
function toNewProductRow(product: BulkProduct, categoryId: string) {
  return {
    slug: product.slug,
    name: product.title,
    category_id: categoryId,
    brand: product.brand || null,
    description: product.description || null,
    specifications: productSpecifications(product),
    price: product.priceGhs,
    stock_quantity: product.stockQuantity,
    is_preorder: product.isPreorder,
    images: product.imageUrl ? [product.imageUrl] : [],
    status: "active" as const,
  };
}

/**
 * Patch for a product that already exists. Never includes stock_quantity or status.
 * Description and images are only included when the import row actually provides them,
 * so a blank cell cannot wipe existing content.
 */
function toUpdateProductPatch(product: BulkProduct, categoryId: string) {
  return {
    name: product.title,
    category_id: categoryId,
    brand: product.brand || null,
    specifications: productSpecifications(product),
    price: product.priceGhs,
    is_preorder: product.isPreorder,
    ...(product.description ? { description: product.description } : {}),
    ...(product.imageUrl ? { images: [product.imageUrl] } : {}),
  };
}

function productSpecifications(product: BulkProduct) {
  return {
    sub_category: product.subCategory || product.categoryName,
    is_preorder: product.isPreorder,
    ...(product.estimatedDelivery ? { estimated_delivery: product.estimatedDelivery } : {}),
    marketplace: "Ghana",
  };
}
