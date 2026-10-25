import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

type ImportSummary = {
  imported: number;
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
        const definition = BULK_CATEGORIES[product.categorySlug];
        if (definition) categoryDefs.set(definition.slug, definition);
      }

      const categoryPayload = [...categoryDefs.values()].map((category) => ({
        slug: category.slug,
        name: category.name,
        description: category.description,
        sort_order: category.sortOrder,
        is_active: true,
      }));

      const { error: categoryError } = await supabase
        .from("categories")
        .upsert(categoryPayload, { onConflict: "slug" });
      if (categoryError) throw categoryError;
      setProgress(20);

      const { data: categoryRows, error: categoriesError } = await supabase
        .from("categories")
        .select("id, slug");
      if (categoriesError) throw categoriesError;
      const categoryIds = new Map<string, string>();
      for (const category of categoryRows ?? []) {
        categoryIds.set(String(category.slug), String(category.id));
      }

      const rows = ready.map((product) => {
        const categoryId = categoryIds.get(product.categorySlug);
        if (!categoryId) {
          throw new Error(`Category "${product.categoryName}" could not be found.`);
        }
        return toProductRow(product, categoryId);
      });
      setProgress(30);

      let saved = 0;
      for (let index = 0; index < rows.length; index += CHUNK_SIZE) {
        const chunk = rows.slice(index, index + CHUNK_SIZE);
        const { error } = await supabase
          .from("products")
          .upsert(chunk, { onConflict: "slug" });
        if (error) {
          throw new Error(`Batch ${Math.floor(index / CHUNK_SIZE) + 1} failed: ${error.message}`);
        }
        saved += chunk.length;
        const ratio = saved / rows.length;
        setProgress(30 + Math.round(ratio * 70));
      }

      setProgress(100);
      const result: ImportSummary = {
        imported: saved,
        categories: categoryDefs.size,
        preorders: ready.filter((product) => product.isPreorder).length,
        skipped: invalidCount,
      };
      setSummary(result);
      toast.success(`Successfully imported ${saved} local products!`);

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
            <CardDescription>Comma-separated values with a header row, or a JSON array.</CardDescription>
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
                "title,slug,category,sub_category,brand,price_ghs,stock_quantity,is_preorder,estimated_delivery,description,image_url\niPhone 16 Pro Max,iphone-16-pro-max,Smartphones,Smartphones,Apple,18500,8,false,,Flagship phone,https://..."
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
            {parsed.errors.length === 1 ? "1 problem found" : `${parsed.errors.length} problems found`}
          </p>
          <ul className="list-disc space-y-0.5 pl-6">
            {parsed.errors.slice(0, 12).map((error) => (
              <li key={error}>{error}</li>
            ))}
            {parsed.errors.length > 12 ? (
              <li>...and {parsed.errors.length - 12} more</li>
            ) : null}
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
            </div>
            <div className="flex items-center gap-2">
              {ready.length > 0 ? (
                <Button type="button" onClick={() => void runImport()} disabled={importing}>
                  {importing ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="mr-2 h-4 w-4" />
                  )}
                  {importing ? "Importing..." : `Import ${ready.length} products`}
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
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewRows.map((product, index) => (
                    <PreviewRow key={`${product.slug}-${index}`} product={product} index={index} />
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
              Successfully imported {summary.imported} local products!
            </CardTitle>
            <CardDescription>
              {summary.categories} categories ensured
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
          their storefront filters. Products are imported as active, so they appear in the shop
          immediately after a successful import.
        </p>
      </div>
    </div>
  );
}

function PreviewRow({ product, index }: { product: BulkProduct; index: number }) {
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
          <p>{product.categoryName}</p>
          {product.subCategory ? (
            <p className="text-xs text-muted-foreground">{product.subCategory}</p>
          ) : null}
        </TableCell>
        <TableCell className="text-right tabular-nums">{formatGHS(product.priceGhs)}</TableCell>
        <TableCell className="text-right tabular-nums">{product.stockQuantity}</TableCell>
        <TableCell>
          <Badge variant={valid ? "secondary" : "destructive"}>
            {valid ? "Ready" : "Needs fix"}
          </Badge>
        </TableCell>
      </TableRow>
    </>
  );
}

function toProductRow(product: BulkProduct, categoryId: string) {
  return {
    slug: product.slug,
    name: product.title,
    category_id: categoryId,
    brand: product.brand || null,
    description: product.description || null,
    specifications: {
      sub_category: product.subCategory || product.categoryName,
      is_preorder: product.isPreorder,
      ...(product.estimatedDelivery ? { estimated_delivery: product.estimatedDelivery } : {}),
      marketplace: "Ghana",
    },
    price: product.priceGhs,
    stock_quantity: product.stockQuantity,
    is_preorder: product.isPreorder,
    images: product.imageUrl ? [product.imageUrl] : [],
    status: "active" as const,
  };
}
