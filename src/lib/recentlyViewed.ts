const KEY = "iaura.recentlyViewed";
const MAX = 8;

export function getRecentlyViewed(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const list: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** Remembers a product on this phone/browser only. Nothing is sent anywhere. */
export function rememberProduct(slug: string) {
  try {
    const next = [slug, ...getRecentlyViewed().filter((s) => s !== slug)].slice(0, MAX);
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode or storage full: ignore */
  }
}
