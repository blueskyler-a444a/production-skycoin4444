import { useEffect, useRef } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { clearGuestCart, readGuestCart } from "@/lib/shopCart";

export function ShopCartSync() {
  const { isAuthenticated } = useAuth();
  const merge = trpc.shopCheckout.mergeCart.useMutation();
  const mergedFor = useRef<number | null>(null);
  const user = trpc.auth.me.useQuery(undefined, { retry: false, refetchOnWindowFocus: false });

  useEffect(() => {
    if (!isAuthenticated || !user.data?.id) {
      mergedFor.current = null;
      return;
    }
    if (mergedFor.current === user.data.id) return;
    const guest = readGuestCart();
    mergedFor.current = user.data.id;
    if (guest.length === 0) return;
    merge.mutate({ lines: guest }, {
      onSuccess: () => clearGuestCart(),
    });
  }, [isAuthenticated, user.data?.id, merge]);

  return null;
}
