import { useQueries } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { ProductCard } from "@/components/site/ProductCard";
import { Container } from "@/components/site/Section";
import { productQuery } from "@/lib/catalog";
import { getRecentlyViewed } from "@/lib/recentlyViewed";

/** Products this visitor looked at before. Reads from the browser only, so it starts empty on the server. */
export function RecentlyViewed({ currentSlug }: { currentSlug: string }) {
  const [slugs, setSlugs] = useState<string[]>([]);
  useEffect(() => {
    setSlugs(getRecentlyViewed().filter((s) => s !== currentSlug).slice(0, 4));
  }, [currentSlug]);

  const results = useQueries({ queries: slugs.map((s) => productQuery(s)) });
  const products = results.flatMap((r) => (r.data ? [r.data] : []));
  if (products.length === 0) return null;

  return (
    <Container className="border-t py-12">
      <h2 className="mb-6 text-xl font-bold">Recently viewed</h2>
      <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </Container>
  );
}
