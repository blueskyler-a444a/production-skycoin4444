const WISHLIST_KEY = "sky4444.shop.wishlist.v1";
const RECENT_KEY = "sky4444.shop.recent.v1";

export function readLocalWishlist(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function toggleLocalWishlist(sku: string): string[] {
  const current = readLocalWishlist();
  const next = current.includes(sku) ? current.filter((item) => item !== sku) : [...current, sku];
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("sky-shop-wishlist"));
  return next;
}

export function readRecentlyViewed(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function rememberViewed(sku: string) {
  const next = [sku, ...readRecentlyViewed().filter((item) => item !== sku)].slice(0, 8);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}
