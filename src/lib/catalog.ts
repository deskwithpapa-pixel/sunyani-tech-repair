import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type DbProduct = Database["public"]["Tables"]["products"]["Row"];

export const effectivePrice = (p: Pick<DbProduct, "price" | "sale_price">) =>
  p.sale_price != null && p.sale_price < p.price ? p.sale_price : p.price;

export const discountPercent = (p: Pick<DbProduct, "price" | "sale_price">) =>
  p.sale_price != null && p.sale_price < p.price
    ? Math.round(((p.price - p.sale_price) / p.price) * 100)
    : 0;

export const productImage = (p: Pick<DbProduct, "images">) => p.images?.[0] ?? null;

export const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: async (): Promise<Category[]> => {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return data ?? [];
  },
  staleTime: 5 * 60_000,
});

export type ProductFilters = {
  search?: string;
  categorySlug?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  sort?: "newest" | "price-asc" | "price-desc" | "name";
  featured?: boolean;
  flashDeal?: boolean;
  limit?: number;
};

export const productsQuery = (filters: ProductFilters = {}) =>
  queryOptions({
    queryKey: ["products", filters],
    queryFn: async (): Promise<DbProduct[]> => {
      let q = supabase.from("products").select("*, categories(slug, name)").eq("status", "active");

      if (filters.search) {
        const term = `%${filters.search}%`;
        q = q.or(`name.ilike.${term},brand.ilike.${term},description.ilike.${term}`);
      }
      if (filters.brand) q = q.eq("brand", filters.brand);
      if (filters.minPrice != null) q = q.gte("price", filters.minPrice);
      if (filters.maxPrice != null) q = q.lte("price", filters.maxPrice);
      if (filters.inStockOnly) q = q.gt("stock_quantity", 0);
      if (filters.featured) q = q.eq("is_featured", true);
      if (filters.flashDeal) q = q.eq("is_flash_deal", true);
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
      const rows = (data ?? []) as unknown as (DbProduct & {
        categories: { slug: string; name: string } | null;
      })[];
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
