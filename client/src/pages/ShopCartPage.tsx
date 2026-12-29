import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useShopCart } from "@/hooks/useShopCart";
import { trpc } from "@/lib/trpc";
import { formatUsd } from "@shared/super-shop-catalog";
import { ShopProductImage } from "@/components/ShopProductImage";

export default function ShopCartPage() {
  const { lines, setQuantity } = useShopCart();
  const quote = trpc.shopCheckout.quote.useQuery({ lines, country: "US" }, { enabled: lines.length > 0 });
  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden px-4 py-6 text-zinc-100">
      <div className="container mx-auto max-w-3xl space-y-4">
        <h1 className="text-3xl font-black">Cart</h1>
        {lines.length === 0 ? <p className="text-sm text-zinc-500">Your cart is empty. <Link href="/shop" className="text-cyan-300 underline">Browse Super Shop</Link></p> : (
          <>
            {quote.data?.lines.map((line) => (
              <div key={`${line.sku}-${line.variant ?? ""}`} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0b1016] p-3">
                <ShopProductImage src={line.image} alt="" width={64} height={64} className="h-16 w-16 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{line.title}</div>
                  <div className="font-mono text-xs text-zinc-500">{line.variant || "Standard"} · {formatUsd(line.retailPriceCents)}</div>
                </div>
                <Input className="w-16" type="number" min={0} max={10} value={line.quantity} onChange={(e) => setQuantity(line.sku, line.variant, Number(e.target.value))} />
              </div>
            ))}
            <div className="rounded-2xl border border-cyan-500/20 p-4 font-mono text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatUsd(quote.data?.totals.subtotalCents ?? 0)}</span></div>
              <div className="flex justify-between text-zinc-400"><span>Shipping and tax estimated at checkout</span></div>
            </div>
            <Link href="/shop/checkout"><Button className="w-full">Continue to checkout</Button></Link>
          </>
        )}
      </div>
    </div>
  );
}
