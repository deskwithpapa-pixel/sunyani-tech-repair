import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { CATEGORIES as FALLBACK_CATEGORIES } from "@/lib/site";

export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type DbProduct = Database["public"]["Tables"]["products"]["Row"];
export type ProductWithCategory = DbProduct & {
  categories: { slug: string; name: string } | null;
};

/** Public bucket used for uploaded product imagery. */
export const PRODUCT_IMAGE_BUCKET = "products";

/** Supabase project URL (e.g. https://abc.supabase.co) — never a secret. */
const SUPABASE_URL = (import.meta.env["VITE_SUPABASE_URL"] ?? process.env["SUPABASE_URL"] ?? "")
  .trim()
  .replace(/\/+$/, "");

/** Most a customer can order at once for a supplier-fulfilled product (no stock is held). */
export const SUPPLIER_ORDER_LIMIT = 10;

export const isSupplierProduct = (p: Pick<DbProduct, "fulfilment_type">) =>
  p.fulfilment_type === "supplier";

/** How many a customer can add to the basket: stock for own items, a fixed limit for supplier items. */
export const availableQuantity = (p: Pick<DbProduct, "fulfilment_type" | "stock_quantity">) =>
  isSupplierProduct(p) ? SUPPLIER_ORDER_LIMIT : Math.max(0, p.stock_quantity);

export const effectivePrice = (p: Pick<DbProduct, "price" | "sale_price" | "compare_at_price">) => {
  if (p.sale_price != null && p.sale_price < p.price) return p.sale_price;
  if (p.compare_at_price != null && p.compare_at_price > p.price) return p.price;
  return p.price;
};

export const discountPercent = (
  p: Pick<DbProduct, "price" | "sale_price" | "compare_at_price">,
) => {
  if (p.sale_price != null && p.sale_price < p.price) {
    return Math.round(((p.price - p.sale_price) / p.price) * 100);
  }
  if (p.compare_at_price != null && p.compare_at_price > p.price) {
    return Math.round(((p.compare_at_price - p.price) / p.compare_at_price) * 100);
  }
  return 0;
};

export const getOriginalPrice = (
  p: Pick<DbProduct, "price" | "sale_price" | "compare_at_price">,
) => {
  if (p.sale_price != null && p.sale_price < p.price) return p.price;
  if (p.compare_at_price != null && p.compare_at_price > p.price) return p.compare_at_price;
  return null;
};

/**
 * Normalises a stored image reference into a renderable URL.
 *
 * Handles absolute URLs (http/https/data), public Supabase storage URLs and
 * bare storage paths (e.g. `abc-123.png` -> public storage object URL).
 * Returns null when the value is empty or cannot be resolved.
 */
export const resolveImageUrl = (raw: string | null | undefined): string | null => {
  const value = (raw ?? "").trim();
  if (!value) return null;

  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  if (value.startsWith("//")) return `https:${value}`;
  if (value.startsWith("/")) return value;

  if (!SUPABASE_URL) return null;

  const path = value.replace(/^\/+/, "");
  if (!path) return null;
  return `${SUPABASE_URL}/storage/v1/object/public/${PRODUCT_IMAGE_BUCKET}/${path}`;
};

type ImageSource = {
  images?: string[] | null;
  image_url?: string | null;
};

/**
 * Resolves the primary image for a product.
 * Falls back through `images[]` then `image_url` and returns null when the
 * product has no usable image so callers can render a placeholder.
 */
export const productImage = (p: ImageSource): string | null => {
  const fromArray = (p.images ?? [])
    .map((img) => resolveImageUrl(img))
    .find((img): img is string => Boolean(img));
  if (fromArray) return fromArray;
  return resolveImageUrl(p.image_url);
};

/** All usable images for a product, de-duplicated and in order. */
export const productImages = (p: ImageSource): string[] => {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...(p.images ?? []), p.image_url ?? null]) {
    const url = resolveImageUrl(raw);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push(url);
  }
  return out;
};

export const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: async (): Promise<Category[]> => {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return data ?? [];
  },
  staleTime: 5 * 60_000,
});

/** Resolves a single category (by slug) so products can be filtered by its id. */
export const categoryQuery = (slug: string) =>
  queryOptions({
    queryKey: ["category", slug],
    queryFn: async (): Promise<Category | null> => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      return data ?? null;
    },
    staleTime: 5 * 60_000,
  });

export type CategoryOption = {
  id: string | null;
  slug: string;
  name: string;
  description: string | null;
  /** Lucide icon name from the database (may be empty). */
  icon: string | null;
  /** Emoji used as a visual fallback in menus. */
  emoji: string;
};

const STATIC_SLUGS = new Set(FALLBACK_CATEGORIES.map((c) => c.slug));

const emojiFor = (slug: string) => FALLBACK_CATEGORIES.find((c) => c.slug === slug)?.emoji ?? "📦";

/**
 * Categories for navigation and filters.
 *
 * Reads the live `categories` table (de-duplicated by name so a renamed
 * legacy row cannot show twice) and falls back to the static list in
 * `src/lib/site.ts` while the database is unreachable.
 */
export const useCategoryOptions = () => {
  const { data, isPending, isError } = useQuery(categoriesQuery);

  const fromDb: CategoryOption[] = [];
  for (const c of data ?? []) {
    const key = c.name.trim().toLowerCase();
    const existing = fromDb.find((o) => o.name.trim().toLowerCase() === key);
    if (!existing) {
      fromDb.push({
        id: c.id,
        slug: c.slug,
        name: c.name,
        description: c.description,
        icon: c.icon,
        emoji: emojiFor(c.slug),
      });
      continue;
    }
    // Prefer the slug that matches the static list so both stay in sync.
    if (STATIC_SLUGS.has(c.slug) && !STATIC_SLUGS.has(existing.slug)) {
      existing.id = c.id;
      existing.slug = c.slug;
      existing.name = c.name;
      existing.description = c.description;
      existing.icon = c.icon;
      existing.emoji = emojiFor(c.slug);
    }
  }

  // The built-in list is only a safety net for when the database cannot be reached.
  // An empty database means "no categories yet", which must not bring back old ones.
  const categories: CategoryOption[] =
    fromDb.length > 0 || !isError
      ? fromDb
      : FALLBACK_CATEGORIES.map((c) => ({
          id: null,
          slug: c.slug,
          name: c.name,
          description: c.description,
          icon: null,
          emoji: c.emoji,
        }));

  return {
    categories,
    isPending,
    isError,
    /** Resolves a category id by slug — used for strict product filtering. */
    idForSlug: (slug: string | undefined) =>
      slug ? (categories.find((c) => c.slug === slug)?.id ?? null) : null,
  };
};

export type ProductFilters = {
  search?: string;
  /** Filter by resolved category id — strict, server-side isolation. */
  categoryId?: string;
  /** Filter across several resolved category ids. */
  categoryIds?: string[];
  /** Fallback slug filter (client side) when no category id is available. */
  categorySlug?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  sort?: "newest" | "price-asc" | "price-desc" | "name";
  featured?: boolean;
  flashDeal?: boolean;
  /** Products flagged for the Pre-Order catalogue. */
  isPreorder?: boolean;
  /** Products flagged for the Originals pure quality catalogue. */
  isOriginal?: boolean;
  /** Products on sale (sale_price set) or flagged as featured flash items. */
  onSale?: boolean;
  /** Exclude a specific product id server-side (e.g. related products). */
  excludeId?: string;
  limit?: number;
};

export const productsQuery = (filters: ProductFilters = {}) =>
  queryOptions({
    queryKey: ["products", filters],
    queryFn: async (): Promise<ProductWithCategory[]> => {
      let q = supabase.from("products").select("*, categories(slug, name)").eq("status", "active");

      if (filters.search) {
        const term = filters.search.replace(/[,()]/g, " ").replace(/\s+/g, " ").trim();
        if (term) {
          const pattern = `%${term}%`;
          q = q.or(`name.ilike.${pattern},brand.ilike.${pattern},description.ilike.${pattern}`);
        }
      }
      if (filters.categoryId) q = q.eq("category_id", filters.categoryId);
      if (filters.categoryIds?.length) q = q.in("category_id", filters.categoryIds);
      if (filters.brand) q = q.eq("brand", filters.brand);
      if (filters.minPrice != null) q = q.gte("price", filters.minPrice);
      if (filters.maxPrice != null) q = q.lte("price", filters.maxPrice);
      if (filters.inStockOnly) q = q.or("stock_quantity.gt.0,fulfilment_type.eq.supplier");
      if (filters.featured) q = q.eq("is_featured", true);
      if (filters.flashDeal) q = q.eq("is_flash_deal", true);
      if (filters.isPreorder) q = q.eq("is_preorder", true);
      if (filters.isOriginal) q = q.eq("is_original", true);
      if (filters.excludeId) q = q.neq("id", filters.excludeId);
      if (filters.onSale && !filters.search) {
        q = q.or("sale_price.not.is.null,is_flash_deal.eq.true");
      }
      if (filters.limit) q = q.limit(filters.limit);

      switch (filters.sort) {
        case "price-asc":
          q = q.order("price", { ascending: true });
          break;
        case "price-desc":
          q = q.order("price", { ascending: false });
          break;
        case "name":
          q = q.order("name", { ascending: true });
          break;
        default:
          q = q.order("created_at", { ascending: false });
      }

      const { data, error } = await q;
      if (error) throw error;
      const rows = (data ?? []) as unknown as ProductWithCategory[];
      return filters.categorySlug
        ? rows.filter((r) => r.categories?.slug === filters.categorySlug)
        : rows;
    },
  });

export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: ["product", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, categories(slug, name)")
        .eq("slug", slug)
        .eq("status", "active")
        .maybeSingle();
      if (error) throw error;
      return data as (DbProduct & { categories: { slug: string; name: string } | null }) | null;
    },
  });

export const wishlistQuery = (userId: string | null) =>
  queryOptions({
    queryKey: ["wishlist", userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("wishlist_items")
        .select("id, product_id, products(*)")
        .eq("user_id", userId);
      if (error) throw error;
      return (data ?? []) as unknown as {
        id: string;
        product_id: string;
        products: DbProduct | null;
      }[];
    },
    enabled: Boolean(userId),
  });
