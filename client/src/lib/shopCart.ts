import { SHOP_CART_STORAGE_KEY, mergeShopCarts, normalizeCartLine, type ShopCartLine } from "@shared/shop-checkout";

export function readGuestCart(): ShopCartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SHOP_CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return mergeShopCarts(parsed, []);
  } catch {
    return [];
  }
}

export function writeGuestCart(lines: ShopCartLine[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SHOP_CART_STORAGE_KEY, JSON.stringify(mergeShopCarts(lines, [])));
}

export function addGuestCartLine(line: ShopCartLine): ShopCartLine[] {
  const next = mergeShopCarts([line], readGuestCart());
  writeGuestCart(next);
  return next;
}

export function updateGuestCartLine(sku: string, variant: string | undefined, quantity: number): ShopCartLine[] {
  const current = readGuestCart().filter((line) => !(line.sku === sku && (line.variant ?? "") === (variant ?? "")));
  const normalized = quantity > 0 ? normalizeCartLine({ sku, quantity, variant }) : null;
  const next = normalized ? [...current, normalized] : current;
  writeGuestCart(next);
  return next;
}

export function clearGuestCart() {
  writeGuestCart([]);
}

export function guestCartCount(lines = readGuestCart()): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}
