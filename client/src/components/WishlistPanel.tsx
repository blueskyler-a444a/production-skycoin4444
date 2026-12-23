import { useState } from "react";
import { Gift } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { WISHLIST_PRIVACY_DISCLOSURE } from "@shared/sprint80";

export function WishlistPanel({
  userId,
  canEdit = false,
  compact = false,
}: {
  userId: number;
  canEdit?: boolean;
  compact?: boolean;
}) {
  const { isAuthenticated, user } = useAuth();
  const list = trpc.wishlist.list.useQuery({ userId });
  const gift = trpc.wishlist.gift.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else if (result.checkoutUrl) window.location.href = result.checkoutUrl;
      else toast.success("Spoil from Shop recorded. Shipping stays private.");
    },
  });
  const remove = trpc.wishlist.remove.useMutation({ onSuccess: () => list.refetch() });
  const items = list.data?.items ?? [];
  const own = user?.id === userId;

  return (
    <section className={`rounded-xl border border-white/10 ${compact ? "p-3" : "p-4"}`} data-testid="wishlist-panel">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Gift className="h-4 w-4 text-[#f59e0b]" /> Super Shop wishlist</h3>
      {!compact && <p className="mt-1 text-[11px] leading-5 text-zinc-500">{WISHLIST_PRIVACY_DISCLOSURE}</p>}
      {items.length === 0 ? <p className="mt-2 text-xs text-zinc-500">No wishlist items yet.</p> : (
        <div className="mt-3 space-y-2">
          {items.map((item) => (
            <div key={item.sku} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 p-2 text-sm">
              <span>{item.glyph} {item.title} · {item.sky444t} SKY444T</span>
              <div className="flex gap-2">
                {canEdit && own && <Button size="sm" variant="outline" onClick={() => remove.mutate({ sku: item.sku })}>Remove</Button>}
                {isAuthenticated && !own && (
                  <>
                    <Button size="sm" data-testid="spoil-from-shop" onClick={() => gift.mutate({ recipientId: userId, sku: item.sku, paymentMethod: "sky444t" })}>Spoil from Shop</Button>
                    <Button size="sm" variant="outline" onClick={() => gift.mutate({ recipientId: userId, sku: item.sku, paymentMethod: "stripe" })}>Stripe test</Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
