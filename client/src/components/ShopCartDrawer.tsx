import { Link } from "wouter";
import { useShopCart } from "@/hooks/useShopCart";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { formatUsd } from "@shared/super-shop-catalog";
import { SHOP_FREE_SHIPPING_CENTS } from "@shared/shop-checkout";
import { ShopProductImage } from "@/components/ShopProductImage";

export function ShopCartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lines, setQuantity, count } = useShopCart();
  const quote = trpc.shopCheckout.quote.useQuery({ lines, country: "US" }, { enabled: open && lines.length > 0 });
  const subtotal = quote.data?.totals.subtotalCents ?? 0;
  const remaining = Math.max(0, SHOP_FREE_SHIPPING_CENTS - subtotal);
  const progress = Math.min(100, Math.round((subtotal / SHOP_FREE_SHIPPING_CENTS) * 100));
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[150] bg-black/70" onClick={onClose} data-testid="shop-cart-drawer">
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-[#070b10] p-4" onClick={(event) => event.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Cart drawer ({count})</h2>
          <Button variant="outline" size="sm" onClick={onClose}>Close</Button>
        </div>
        <div className="mb-3">
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-emerald-400" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1 text-xs text-zinc-400">{remaining === 0 ? "Free US shipping unlocked" : `${formatUsd(remaining)} away from free US shipping`}</p>
        </div>
        <div className="flex-1 space-y-2 overflow-y-auto">
          {quote.isPending && lines.length > 0 && <p role="status" className="text-sm text-zinc-500">Loading cart totals…</p>}
          {quote.isError && (
            <div role="alert" className="rounded-xl border border-amber-400/30 p-3 text-sm text-amber-200">
              Cart totals could not load.
              <button type="button" className="ml-2 underline" onClick={() => quote.refetch()}>Retry</button>
            </div>
          )}
          {(quote.data?.lines ?? []).map((line) => (
            <div key={`${line.sku}-${line.variant ?? ""}`} className="flex items-center gap-2 rounded-xl border border-white/10 p-2">
              <ShopProductImage src={line.image} alt="" width={48} height={48} className="h-12 w-12 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{line.title}</p>
                <p className="font-mono text-xs text-zinc-500">{line.variant || "Standard"} · {formatUsd(line.retailPriceCents)}</p>
              </div>
              <input className="w-12 rounded border border-white/10 bg-black/40 px-1 text-sm" type="number" min={0} max={10} value={line.quantity} onChange={(event) => setQuantity(line.sku, line.variant, Number(event.target.value))} />
            </div>
          ))}
          {lines.length === 0 && <p className="text-sm text-zinc-500">Your cart is empty.</p>}
        </div>
        <Link href="/shop/checkout" className="mt-3"><Button className="w-full">Checkout</Button></Link>
      </aside>
    </div>
  );
}
