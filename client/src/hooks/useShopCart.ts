import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { addGuestCartLine, guestCartCount, readGuestCart, updateGuestCartLine, writeGuestCart } from "@/lib/shopCart";
import type { ShopCartLine } from "@shared/shop-checkout";

export function useShopCart() {
  const { isAuthenticated } = useAuth();
  const accountCart = trpc.shopCheckout.cart.useQuery(undefined, { enabled: isAuthenticated });
  const saveCart = trpc.shopCheckout.saveCart.useMutation({
    onSuccess: () => accountCart.refetch(),
  });
  const [guestLines, setGuestLines] = useState<ShopCartLine[]>(() => readGuestCart());

  useEffect(() => {
    const sync = () => setGuestLines(readGuestCart());
    window.addEventListener("storage", sync);
    window.addEventListener("sky-shop-cart", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("sky-shop-cart", sync);
    };
  }, []);

  const lines = isAuthenticated ? (accountCart.data ?? []) : guestLines;
  const count = useMemo(() => guestCartCount(lines), [lines]);

  const persist = useCallback((next: ShopCartLine[]) => {
    if (isAuthenticated) saveCart.mutate({ lines: next });
    else {
      writeGuestCart(next);
      setGuestLines(next);
      window.dispatchEvent(new Event("sky-shop-cart"));
    }
  }, [isAuthenticated, saveCart]);

  const addItem = useCallback((line: ShopCartLine) => {
    if (isAuthenticated) {
      const merged = [...lines];
      const existing = merged.find((item) => item.sku === line.sku && (item.variant ?? "") === (line.variant ?? ""));
      if (existing) existing.quantity = Math.min(10, existing.quantity + line.quantity);
      else merged.push(line);
      persist(merged);
    } else {
      setGuestLines(addGuestCartLine(line));
      window.dispatchEvent(new Event("sky-shop-cart"));
    }
  }, [isAuthenticated, lines, persist]);

  const setQuantity = useCallback((sku: string, variant: string | undefined, quantity: number) => {
    if (isAuthenticated) {
      const next = lines
        .map((item) => item.sku === sku && (item.variant ?? "") === (variant ?? "") ? { ...item, quantity } : item)
        .filter((item) => item.quantity > 0);
      persist(next);
    } else {
      setGuestLines(updateGuestCartLine(sku, variant, quantity));
      window.dispatchEvent(new Event("sky-shop-cart"));
    }
  }, [isAuthenticated, lines, persist]);

  return { lines, count, addItem, setQuantity, persist, isAuthenticated, loading: isAuthenticated && accountCart.isLoading };
}
