import { createFileRoute } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { SITE_URL } from "@/lib/site";

// Public pages only. Admin, account, basket and checkout pages are left out on purpose.
const PAGES = [
  "/",
  "/shop",
  "/accessories",
  "/originals",
  "/pre-orders",
  "/deals",
  "/services",
  "/repairs",
  "/trade-in",
  "/buy-sell",
  "/about",
  "/contact",
  "/blog",
  "/track-order",
  "/track-repair",
  "/privacy",
  "/terms",
];

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const urls: { loc: string; lastmod?: string }[] = PAGES.map((p) => ({ loc: `${SITE_URL}${p}` }));

        // If the shop's data can't be read, the sitemap still lists the fixed pages.
        try {
          const [products, categories] = await Promise.all([
            supabase.from("products").select("slug, updated_at").eq("status", "active"),
            supabase.from("categories").select("slug"),
          ]);
          for (const c of categories.data ?? []) {
            urls.push({ loc: `${SITE_URL}/category/${encodeURIComponent(c.slug)}` });
          }
          for (const p of products.data ?? []) {
            urls.push({
              loc: `${SITE_URL}/product/${encodeURIComponent(p.slug)}`,
              ...(p.updated_at ? { lastmod: p.updated_at.slice(0, 10) } : {}),
            });
          }
        } catch {
          /* keep the fixed pages */
        }

        const body =
          `<?xml version="1.0" encoding="UTF-8"?>\n` +
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
          urls
            .map(
              (u) =>
                `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}</url>`,
            )
            .join("\n") +
          `\n</urlset>\n`;

        return new Response(body, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
