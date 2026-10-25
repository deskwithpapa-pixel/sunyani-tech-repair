/// <reference types="node" />
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const ROOT = process.cwd();
const CSV_PATH = resolve(ROOT, "src/data/iaura_catalog.csv");
const CHUNK_SIZE = 50;

loadEnvFile();

type CategoryDefinition = {
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
};

const CATEGORY_DEFINITIONS: Record<string, CategoryDefinition> = {
  smartphones: {
    slug: "smartphones",
    name: "Smartphones",
    description: "Latest phones from Apple, Samsung, Tecno and more",
    sortOrder: 1,
  },
  "electronics-tech": {
    slug: "electronics-tech",
    name: "Electronics & Tech",
    description: "Smartphones, Laptops, Audio",
    sortOrder: 2,
  },
  "chargers-cables": {
    slug: "chargers-cables",
    name: "Chargers & Cables",
    description: "Fast chargers, USB-C cables and adapters",
    sortOrder: 3,
  },
  cases: {
    slug: "cases",
    name: "Phone Cases",
    description: "Shockproof, clear and rugged covers",
    sortOrder: 4,
  },
  "screen-protectors": {
    slug: "screen-protectors",
    name: "Screen Protectors",
    description: "Tempered glass and hydrogel films",
    sortOrder: 5,
  },
  earbuds: {
    slug: "earbuds",
    name: "Earbuds & Headphones",
    description: "Wireless earbuds and over-ear headphones",
    sortOrder: 6,
  },
  "power-banks": {
    slug: "power-banks",
    name: "Power Banks",
    description: "10,000mAh to 30,000mAh power banks",
    sortOrder: 7,
  },
  smartwatches: {
    slug: "smartwatches",
    name: "Smartwatches",
    description: "Fitness trackers and smart watches",
    sortOrder: 8,
  },
  accessories: {
    slug: "accessories",
    name: "Other Accessories",
    description: "Car chargers, holders and everyday add-ons",
    sortOrder: 9,
  },
  "tech-repair-parts": {
    slug: "tech-repair-parts",
    name: "Tech Repair & Spare Parts",
    description: "Replacement Screens, Batteries, Toolkits",
    sortOrder: 10,
  },
};

const SUB_CATEGORY_ALIASES: Record<string, string> = {
  smartphones: "smartphones",
  phone: "smartphones",
  phones: "smartphones",
  smartwatches: "smartwatches",
  smartwatch: "smartwatches",
  wearables: "smartwatches",
  "power banks": "power-banks",
  powerbank: "power-banks",
  "power bank": "power-banks",
  audio: "earbuds",
  earbuds: "earbuds",
  headphones: "earbuds",
  speakers: "earbuds",
  monitors: "electronics-tech",
  monitor: "electronics-tech",
  displays: "electronics-tech",
  laptops: "electronics-tech",
  laptop: "electronics-tech",
  tablets: "electronics-tech",
  tablet: "electronics-tech",
  computing: "electronics-tech",
  gaming: "electronics-tech",
  "creator gear": "electronics-tech",
  "chargers and cables": "chargers-cables",
  chargers: "chargers-cables",
  cables: "chargers-cables",
  cases: "cases",
  "phone cases": "cases",
  "screen protectors": "screen-protectors",
  accessories: "accessories",
  "pre orders": "electronics-tech",
};

const COLUMNS = [
  "title",
  "slug",
  "category",
  "sub_category",
  "price_ghs",
  "stock",
  "is_preorder",
  "estimated_delivery",
  "description",
  "image_url",
] as const;

type CatalogColumn = (typeof COLUMNS)[number];
type CatalogRow = Record<CatalogColumn, string>;

type ParsedCsv = {
  headers: string[];
  rows: string[][];
};

type NormalizedProduct = {
  slug: string;
  name: string;
  categorySlug: string;
  brand: string | null;
  description: string | null;
  specifications: Record<string, unknown>;
  price: number;
  stock_quantity: number;
  images: string[];
  status: "active";
  is_featured: boolean;
  is_preorder: boolean;
};

type ProductUpsert = Omit<NormalizedProduct, "categorySlug"> & {
  category_id: string | null;
};

type CliOptions = {
  dryRun: boolean;
  sqlPath: string | null;
};

const KNOWN_BRANDS = [
  "Apple",
  "Samsung",
  "Google",
  "Tecno",
  "Anker",
  "Baseus",
  "EcoFlow",
  "Sony",
  "JBL",
  "Bose",
  "Nothing",
  "LG",
  "Dell",
  "ASUS",
  "Microsoft",
  "Garmin",
  "Amazfit",
  "Spigen",
  "Ringke",
  "OtterBox",
  "Whitestone",
  "DJI",
  "Insta360",
];

main().catch((error: unknown) => {
  console.error("\n[import-catalog] Failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});

async function main() {
  console.log(`[import-catalog] Reading ${CSV_PATH}`);
  if (!existsSync(CSV_PATH)) {
    throw new Error(`Catalog not found at ${CSV_PATH}`);
  }

  const parsed = parseCsv(readFileSync(CSV_PATH, "utf8"));
  const rows = toCatalogRows(parsed);
  if (rows.length === 0) {
    throw new Error("Catalog is empty.");
  }

  const usedCategories = new Map<string, CategoryDefinition>();
  const normalized: NormalizedProduct[] = rows.map((row) => {
    const definition = categoryForRow(row);
    usedCategories.set(definition.slug, definition);
    const name = row.title.trim();
    const isPreorder = parseBoolean(row.is_preorder);
    const image = row.image_url.trim();
    return {
      slug: normalizeSlug(row.slug || name),
      name,
      categorySlug: definition.slug,
      brand: inferBrand(name),
      description: row.description.trim() || null,
      specifications: {
        sub_category: row.sub_category.trim() || definition.name,
        is_preorder: isPreorder,
        estimated_delivery: row.estimated_delivery.trim() || "1-3 days across Ghana",
        marketplace: "Ghana",
      },
      price: parsePrice(row.price_ghs, row),
      stock_quantity: parseStock(row.stock, row),
      images: image ? [image] : [],
      status: "active",
      is_featured: false,
      is_preorder: isPreorder,
    };
  });

  const options = parseArgs();
  const categories = [...usedCategories.values()];
  console.log(
    `[import-catalog] Parsed ${normalized.length} products across ${categories.length} categories (${categories
      .map((c) => c.slug)
      .join(", ")}).`,
  );

  if (options.dryRun) {
    for (const category of categories) {
      const count = normalized.filter((p) => p.categorySlug === category.slug).length;
      console.log(`[import-catalog]   ${category.slug}: ${count} products`);
    }
    console.log("[import-catalog] Dry run complete. No database writes performed.");
    return;
  }

  if (options.sqlPath) {
    writeFileSync(resolve(ROOT, options.sqlPath), buildSeedSql(categories, normalized), "utf8");
    console.log(`[import-catalog] SQL seed written to ${options.sqlPath}`);
    return;
  }

  const supabaseUrl = (process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "")
    .trim()
    .replace(/\/+$/, "");
  const key =
    process.env["SUPABASE_SERVICE_ROLE_KEY"] ??
    process.env["SUPABASE_PUBLISHABLE_KEY"] ??
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];

  if (!supabaseUrl || !key) {
    throw new Error("Missing Supabase credentials in .env");
  }
  if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
    console.warn(
      "[import-catalog] SUPABASE_SERVICE_ROLE_KEY is not set; writes may be blocked by row-level security. Use --sql to generate a runnable seed instead.",
    );
  }

  const supabase = createClient(supabaseUrl, key, {
    global: { fetch: createFetch(key) },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log(`[import-catalog] Ensuring ${categories.length} categories...`);
  const categoryPayload = categories.map((c) => ({
    slug: c.slug,
    name: c.name,
    description: c.description,
    sort_order: c.sortOrder,
    is_active: true,
  }));
  const { error: categoryError } = await supabase.from("categories").upsert(categoryPayload, { onConflict: "slug" });
  if (categoryError) throw new Error(`Category upsert failed: ${categoryError.message}`);

  const { data: categoryRows, error: categoriesError } = await supabase.from("categories").select("id, slug");
  if (categoriesError) throw new Error(`Could not read categories: ${categoriesError.message}`);
  const categoryIds = new Map<string, string>();
  for (const category of categoryRows ?? []) {
    categoryIds.set(String(category.slug), String(category.id));
  }

  const products: ProductUpsert[] = normalized.map(({ categorySlug, ...product }) => {
    const categoryId = categoryIds.get(categorySlug) ?? null;
    if (!categoryId) throw new Error(`Category "${categorySlug}" was not found after upsert.`);
    return { ...product, category_id: categoryId };
  });

  console.log(`[import-catalog] Upserting ${products.length} products...`);
  let imported = 0;
  for (let index = 0; index < products.length; index += CHUNK_SIZE) {
    const chunk = products.slice(index, index + CHUNK_SIZE);
    const { error } = await supabase.from("products").upsert(chunk, { onConflict: "slug" });
    if (error) throw new Error(`Product upsert failed at row ${index + 1}: ${error.message}`);
    imported += chunk.length;
    console.log(`[import-catalog] ${imported}/${products.length} products saved`);
  }

  const preorderCount = products.filter((p) => p.is_preorder).length;
  console.log(`[import-catalog] Done. ${imported} products active, ${preorderCount} flagged as global pre-orders.`);
}

function parseArgs(): CliOptions {
  const args = process.argv.slice(2);
  const options: CliOptions = { dryRun: false, sqlPath: null };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--sql") {
      options.sqlPath = args[index + 1] ?? "supabase/seed_iaura_catalog.sql";
      index += 1;
    }
  }
  return options;
}

function buildSeedSql(categories: CategoryDefinition[], products: NormalizedProduct[]): string {
  const lines: string[] = [
    "-- Generated by src/scripts/importCatalog.ts — rerun with `npx tsx src/scripts/importCatalog.ts --sql`",
    "-- Safe to run repeatedly in the Supabase SQL editor; rows are upserted by slug.",
    "",
    "insert into public.categories (slug, name, description, sort_order, is_active) values",
    categories
      .map(
        (category) =>
          `  (${sqlString(category.slug)}, ${sqlString(category.name)}, ${sqlString(category.description)}, ${category.sortOrder}, true)`,
      )
      .join(",\n"),
    "on conflict (slug) do update set",
    "  name = excluded.name,",
    "  description = excluded.description,",
    "  sort_order = excluded.sort_order,",
    "  is_active = excluded.is_active;",
    "",
    "insert into public.products (slug, name, category_id, brand, description, specifications, price, stock_quantity, images, status, is_featured, is_preorder) values",
    products
      .map((product) => {
        const imageArray =
          product.images.length > 0
            ? `array[${product.images.map(sqlString).join(", ")}]`
            : "array[]::text[]";
        return `  (${sqlString(product.slug)}, ${sqlString(product.name)}, (select id from public.categories where slug = ${sqlString(product.categorySlug)}), ${product.brand ? sqlString(product.brand) : "null"}, ${product.description ? sqlString(product.description) : "null"}, ${sqlString(JSON.stringify(product.specifications))}::jsonb, ${product.price.toFixed(2)}, ${product.stock_quantity}, ${imageArray}, 'active', ${product.is_featured}, ${product.is_preorder})`;
      })
      .join(",\n"),
    "on conflict (slug) do update set",
    "  name = excluded.name,",
    "  category_id = excluded.category_id,",
    "  brand = excluded.brand,",
    "  description = excluded.description,",
    "  specifications = excluded.specifications,",
    "  price = excluded.price,",
    "  stock_quantity = excluded.stock_quantity,",
    "  images = excluded.images,",
    "  status = excluded.status,",
    "  is_featured = excluded.is_featured,",
    "  is_preorder = excluded.is_preorder;",
    "",
  ];
  return lines.join("\n");
}

function sqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function loadEnvFile() {
  const envPath = resolve(ROOT, ".env");
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator === -1) continue;
    const name = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[name] === undefined) process.env[name] = value;
  }
}

function createFetch(apiKey: string): typeof fetch {
  const opaqueKey = apiKey.startsWith("sb_publishable_") || apiKey.startsWith("sb_secret_");
  return (input, init) => {
    const headers = new Headers(typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
    if (init?.headers) new Headers(init.headers).forEach((value, header) => headers.set(header, value));
    if (opaqueKey && headers.get("Authorization") === `Bearer ${apiKey}`) headers.delete("Authorization");
    headers.set("apikey", apiKey);
    return fetch(input, { ...init, headers });
  };
}

function parseCsv(text: string): ParsedCsv {
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === undefined) continue;
    if (inQuotes) {
      if (character === '"') {
        if (text[index + 1] === '"') { field += '"'; index += 1; }
        else inQuotes = false;
      } else { field += character; }
      continue;
    }
    if (character === '"') inQuotes = true;
    else if (character === ",") { record.push(field); field = ""; }
    else if (character === "\n") { record.push(field); records.push(record); record = []; field = ""; }
    else if (character !== "\r") field += character;
  }
  if (field.length > 0 || record.length > 0) { record.push(field); records.push(record); }
  const nonEmpty = records.filter((row) => row.some((cell) => cell.trim() !== ""));
  const headerRow = nonEmpty.shift();
  if (!headerRow) throw new Error("CSV has no header row.");
  return { headers: headerRow.map((header) => header.trim()), rows: nonEmpty };
}

function toCatalogRows(parsed: ParsedCsv): CatalogRow[] {
  const indexByColumn = new Map<string, number>();
  for (const column of COLUMNS) {
    const index = parsed.headers.indexOf(column);
    if (index === -1) throw new Error(`CSV is missing required column "${column}".`);
    indexByColumn.set(column, index);
  }
  return parsed.rows.map((row, position) => {
    const entry = {} as CatalogRow;
    for (const column of COLUMNS) {
      const index = indexByColumn.get(column) ?? -1;
      entry[column] = index >= 0 ? (row[index] ?? "").trim() : "";
    }
    if (!entry.title) throw new Error(`Row ${position + 2} is missing a title.`);
    return entry;
  });
}

function categoryForRow(row: CatalogRow): CategoryDefinition {
  const candidates = [row.sub_category, row.category];
  for (const candidate of candidates) {
    const normalized = normalizeKey(candidate);
    if (!normalized) continue;
    const slug = SUB_CATEGORY_ALIASES[normalized];
    if (slug && CATEGORY_DEFINITIONS[slug]) return CATEGORY_DEFINITIONS[slug];
    const direct = normalizeSlug(candidate);
    if (CATEGORY_DEFINITIONS[direct]) return CATEGORY_DEFINITIONS[direct];
  }
  return CATEGORY_DEFINITIONS["accessories"] as CategoryDefinition;
}

function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
}

function normalizeSlug(value: string): string {
  return value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function parsePrice(value: string, row: CatalogRow): number {
  const cleaned = value.replace(/[^0-9.]/g, "");
  const price = Number.parseFloat(cleaned);
  if (!Number.isFinite(price) || price < 0) throw new Error(`Invalid price_ghs "${value}" for "${row.title}".`);
  return Math.round(price * 100) / 100;
}

function parseStock(value: string, row: CatalogRow): number {
  const stock = Number.parseInt(value.replace(/[^0-9-]/g, ""), 10);
  if (!Number.isFinite(stock) || stock < 0) throw new Error(`Invalid stock "${value}" for "${row.title}".`);
  return stock;
}

function parseBoolean(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return normalized === "true" || normalized === "1" || normalized === "yes";
}

function inferBrand(name: string): string | null {
  const lower = name.toLowerCase();
  for (const brand of KNOWN_BRANDS) {
    if (lower.includes(brand.toLowerCase())) return brand;
  }
  return null;
}
