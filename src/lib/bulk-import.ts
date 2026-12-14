export type BulkCategory = {
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
};

export const BULK_CATEGORIES: Record<string, BulkCategory> = {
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
  toys: {
    slug: "toys",
    name: "Toys",
    description: "Toys and games for kids",
    sortOrder: 11,
  },
  electricals: {
    slug: "electricals",
    name: "Electricals",
    description: "Bulbs, sockets, extension cables and wiring",
    sortOrder: 12,
  },
  "hardware-tools": {
    slug: "hardware-tools",
    name: "Hardware & Tools",
    description: "Hand tools, power tools and fixings",
    sortOrder: 13,
  },
  "home-appliances": {
    slug: "home-appliances",
    name: "Home Appliances",
    description: "Kitchen and household appliances",
    sortOrder: 14,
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
  toys: "toys",
  toy: "toys",
  electricals: "electricals",
  electrical: "electricals",
  hardware: "hardware-tools",
  tools: "hardware-tools",
  "home appliances": "home-appliances",
  appliances: "home-appliances",
  "phone shop": "smartphones",
};

/**
 * Used only when the sheet has no category for a row. First match wins, so the more
 * specific accessory words come before the broad ones (a "phone case" is a case,
 * not a phone). Anything that matches nothing goes to Other Accessories and is
 * flagged in the preview so it can be checked.
 */
const KEYWORD_RULES: Array<[RegExp, string]> = [
  [/\b(screen protectors?|tempered glass|hydrogel)\b/, "screen-protectors"],
  [/\b(case|cases|cover|covers|pouch)\b/, "cases"],
  [/\b(power ?banks?)\b/, "power-banks"],
  [/\b(chargers?|charging|cables?|adapters?|adaptors?|usb|lightning)\b/, "chargers-cables"],
  [/\b(earbuds?|earphones?|headphones?|airpods?|buds|speakers?|headsets?)\b/, "earbuds"],
  [/\b(smart ?watch(es)?|watch|fitness band)\b/, "smartwatches"],
  [/\b(battery|batteries|replacement|spare parts?|lcd|toolkit)\b/, "tech-repair-parts"],
  [
    /\b(iphone|galaxy|redmi|tecno|infinix|itel|pixel|oppo|vivo|huawei|nokia|realme|smartphones?|phones?)\b/,
    "smartphones",
  ],
  [
    /\b(laptops?|macbook|tablets?|ipad|monitors?|keyboards?|mouse|console|playstation|xbox|router)\b/,
    "electronics-tech",
  ],
  [/\b(toys?|lego|dolls?|puzzles?)\b/, "toys"],
  [/\b(bulbs?|sockets?|extension|plugs?|fuse|breaker|wiring|lamps?)\b/, "electricals"],
  [/\b(drill|hammer|screwdrivers?|spanners?|wrench|pliers|paint)\b/, "hardware-tools"],
  [/\b(blender|kettle|iron|fans?|fridge|microwave|cooker|toaster|heater)\b/, "home-appliances"],
];

export function detectCategoryFromText(text: string): BulkCategory | null {
  const lower = text.toLowerCase();
  for (const [pattern, slug] of KEYWORD_RULES) {
    if (pattern.test(lower)) return BULK_CATEGORIES[slug] ?? null;
  }
  return null;
}

function titleCase(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : word))
    .join(" ");
}

export type BulkProduct = {
  title: string;
  slug: string;
  category: string;
  subCategory: string;
  categorySlug: string;
  categoryName: string;
  /** true when the sheet had no category and the system picked one from the product name. */
  categoryAuto: boolean;
  brand: string;
  priceGhs: number;
  stockQuantity: number;
  description: string;
  imageUrl: string;
  isPreorder: boolean;
  estimatedDelivery: string;
  errors: string[];
};

export type BulkParseResult = {
  products: BulkProduct[];
  errors: string[];
  format: "csv" | "json" | null;
};

type RawRecord = Record<string, string>;

/**
 * CSV template with a header row and two PLACEHOLDER rows.
 * The placeholder prices are deliberately invalid (REPLACE_ME) and the slugs start with
 * "example-", so an unedited template can never create live products.
 */
export const CSV_TEMPLATE = [
  "title,slug,category,sub_category,brand,price_ghs,stock_quantity,is_preorder,estimated_delivery,description,image_url",
  'EXAMPLE PRODUCT - replace or delete this row,example-product-1,Smartphones,Smartphones,Brand,REPLACE_ME,0,false,,"Short description.",',
  'EXAMPLE ACCESSORY - replace or delete this row,example-product-2,Accessories,Power Banks,Brand,REPLACE_ME,0,false,,"Short description.",',
].join("\n");

export function parseCatalogText(text: string): BulkParseResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return { products: [], errors: [], format: null };
  }

  let records: RawRecord[];
  let format: "csv" | "json";
  try {
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      format = "json";
      records = parseJsonRecords(trimmed);
    } else {
      format = "csv";
      records = parseCsvRecords(trimmed);
    }
  } catch (error) {
    return {
      products: [],
      errors: [error instanceof Error ? error.message : "Could not parse the pasted content."],
      format: null,
    };
  }

  if (records.length === 0) {
    return { products: [], errors: ["No product rows were found."], format };
  }

  const products: BulkProduct[] = [];
  const errors: string[] = [];
  const seenSlugs = new Set<string>();

  records.forEach((record, index) => {
    const rowNumber = index + 1;
    const rowErrors: string[] = [];

    const title = clean(record["title"] ?? record["name"]);
    if (!title) rowErrors.push("Title is required");

    const slug = normalizeSlug(clean(record["slug"]) || title);
    if (!slug) rowErrors.push("Slug is required");
    if (slug && seenSlugs.has(slug)) {
      rowErrors.push("Duplicate slug in this batch");
    }
    if (slug) seenSlugs.add(slug);
    if (slug.startsWith("example-")) {
      rowErrors.push("Template example row: replace it with a real product or delete it");
    }

    const priceGhs = parsePrice(record["price_ghs"] ?? record["price"]);
    if (!Number.isFinite(priceGhs) || priceGhs <= 0) {
      rowErrors.push("price_ghs must be a number greater than 0");
    }

    const stockQuantity = parseStock(record["stock_quantity"] ?? record["stock"] ?? "0");
    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      rowErrors.push("stock_quantity must be a whole number");
    }

    const imageUrl = clean(record["image_url"] ?? record["images"] ?? record["image"]);
    if (imageUrl && !/^(https?:\/\/|\/)/i.test(imageUrl)) {
      rowErrors.push("image_url must start with http(s):// or /");
    }

    const category = clean(record["category"]);
    const subCategory = clean(record["sub_category"] ?? record["subcategory"]);
    const brand = clean(record["brand"]);
    const resolved = resolveCategory(category, subCategory, `${title} ${brand}`);
    const definition = resolved.category;

    if (rowErrors.length > 0) {
      errors.push(`Row ${rowNumber}: ${rowErrors.join(", ")}`);
    }

    products.push({
      title,
      slug,
      category,
      subCategory,
      categorySlug: definition.slug,
      categoryName: definition.name,
      categoryAuto: resolved.auto,
      brand,
      priceGhs: Number.isFinite(priceGhs) ? priceGhs : 0,
      stockQuantity: Number.isInteger(stockQuantity) ? stockQuantity : 0,
      description: clean(record["description"]),
      imageUrl,
      isPreorder: parseBoolean(record["is_preorder"] ?? "false"),
      estimatedDelivery: clean(record["estimated_delivery"]),
      errors: rowErrors,
    });
  });

  return { products, errors, format };
}

export function resolveCategory(
  category: string,
  subCategory: string,
  productText = "",
): { category: BulkCategory; auto: boolean } {
  for (const candidate of [subCategory, category]) {
    const normalized = normalizeKey(candidate);
    if (!normalized) continue;
    const slug = SUB_CATEGORY_ALIASES[normalized];
    const known = slug ? BULK_CATEGORIES[slug] : BULK_CATEGORIES[normalizeSlug(candidate)];
    if (known) return { category: known, auto: false };
    // A category the system has not seen before: it is created from the sheet.
    const newSlug = normalizeSlug(candidate);
    if (newSlug) {
      return {
        category: { slug: newSlug, name: titleCase(candidate), description: "", sortOrder: 100 },
        auto: false,
      };
    }
  }
  const detected = detectCategoryFromText(productText);
  if (detected) return { category: detected, auto: true };
  return { category: BULK_CATEGORIES["accessories"] as BulkCategory, auto: true };
}

export function normalizeSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseJsonRecords(text: string): RawRecord[] {
  const parsed: unknown = JSON.parse(text);
  const list = Array.isArray(parsed)
    ? parsed
    : parsed &&
        typeof parsed === "object" &&
        Array.isArray((parsed as { products?: unknown }).products)
      ? (parsed as { products: unknown[] }).products
      : null;

  if (!list) {
    throw new Error("JSON must be an array of products (or an object with a products array).");
  }

  return list.map((item) => {
    if (!item || typeof item !== "object") {
      throw new Error("Every JSON product must be an object.");
    }
    const record: RawRecord = {};
    for (const [key, value] of Object.entries(item as Record<string, unknown>)) {
      if (value === null || value === undefined) continue;
      record[normalizeHeader(key)] = Array.isArray(value) ? value.join("|") : String(value);
    }
    return record;
  });
}

function parseCsvRecords(text: string): RawRecord[] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === undefined) continue;

    if (inQuotes) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"') {
      inQuotes = true;
    } else if (character === ",") {
      record.push(field);
      field = "";
    } else if (character === "\n") {
      record.push(field);
      records.push(record);
      record = [];
      field = "";
    } else if (character !== "\r") {
      field += character;
    }
  }

  if (field.length > 0 || record.length > 0) {
    record.push(field);
    records.push(record);
  }

  const nonEmpty = records.filter((row) => row.some((cell) => cell.trim() !== ""));
  const headerRow = nonEmpty.shift();
  if (!headerRow) {
    throw new Error("CSV is empty.");
  }

  const headers = headerRow.map(normalizeHeader);
  if (!headers.includes("title")) {
    throw new Error('CSV must include a "title" column.');
  }

  return nonEmpty.map((row) =>
    Object.fromEntries(headers.map((header, index) => [header, (row[index] ?? "").trim()])),
  );
}

function normalizeHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "");
}

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function clean(value: string | undefined): string {
  return (value ?? "").trim();
}

function parsePrice(value: string | undefined): number {
  const cleaned = clean(value).replace(/[^0-9.]/g, "");
  if (!cleaned) return Number.NaN;
  const price = Number.parseFloat(cleaned);
  return Number.isFinite(price) ? Math.round(price * 100) / 100 : Number.NaN;
}

function parseStock(value: string | undefined): number {
  const cleaned = clean(value).replace(/[^0-9-]/g, "");
  if (!cleaned) return Number.NaN;
  const stock = Number.parseInt(cleaned, 10);
  return Number.isFinite(stock) ? stock : Number.NaN;
}

function parseBoolean(value: string | undefined): boolean {
  const normalized = clean(value).toLowerCase();
  return normalized === "true" || normalized === "1" || normalized === "yes";
}
