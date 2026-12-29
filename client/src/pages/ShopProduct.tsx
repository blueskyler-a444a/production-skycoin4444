import { useEffect, useMemo, useState } from "react";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { formatUsd } from "@shared/super-shop-catalog";
import { useShopCart } from "@/hooks/useShopCart";
import { Shield, Truck, RotateCcw, Lock } from "lucide-react";

export default function ShopProduct() {
  const [, params] = useRoute("/shop/product/:sku");
  const sku = params?.sku ?? "";
  const product = trpc.shopCheckout.product.useQuery({ sku }, { enabled: Boolean(sku) });
  const { addItem } = useShopCart();
  const { isAuthenticated } = useAuth();
  const [variant, setVariant] = useState("");
  const [active, setActive] = useState(0);
  const data = product.data;
  const selectedVariant = variant || data?.variants[0] || "";
  const gallery = data?.gallery ?? [];
  useEffect(() => {
    setVariant("");
    setActive(0);
  }, [sku]);

  const related = useMemo(() => data?.related ?? [], [data]);

  if (product.isLoading) return <div className="cyber-shell min-h-screen p-6 text-zinc-400">Loading product…</div>;
  if (!data) return <div className="cyber-shell min-h-screen p-6 text-zinc-300">This Super Shop listing is unavailable. <Link href="/shop" className="text-cyan-300 underline">Back to shop</Link></div>;

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-zinc-100">
      <div className="container mx-auto grid gap-6 px-4 py-6 lg:grid-cols-2">
        <div>
          <img
            src={gallery[active] ?? data.image}
            alt={data.title}
            width={640}
            height={640}
            loading="eager"
            className="aspect-square w-full rounded-2xl border border-white/10 object-cover"
          />
          <div className="mt-3 flex gap-2 overflow-x-auto">
            {gallery.map((src, index) => (
              <button key={src} type="button" onClick={() => setActive(index)} className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border ${active === index ? "border-cyan-400" : "border-white/10"}`}>
                <img src={src} alt="" width={64} height={64} loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <p className="font-mono text-[11px] tracking-[0.25em] text-cyan-400">{data.sku} · {data.kind === "dropship" ? "+44% dropship" : "Super Shop"}</p>
          <h1 className="text-3xl font-black">{data.title}</h1>
          <p className="text-sm leading-6 text-zinc-400">{data.description}</p>
          <p className="font-mono text-xl text-cyan-300">{formatUsd(data.retailPriceCents)} · {data.sky444tPrice} SKY444T</p>
          <p className="text-xs text-zinc-500">SKY444T is a $0-value Sepolia testnet utility credit, not an investment. Card checkout uses Stripe TEST mode only.</p>
          {data.variants.length > 0 && (
            <div>
              <p className="mb-2 text-xs text-zinc-400">Variant</p>
              <div className="flex flex-wrap gap-2">
                {data.variants.map((item) => (
                  <button key={item} type="button" onClick={() => setVariant(item)} className={`rounded-full border px-3 py-1 font-mono text-xs ${selectedVariant === item ? "border-cyan-400 bg-cyan-400/10 text-cyan-200" : "border-white/10 text-zinc-400"}`}>{item}</button>
                ))}
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => { addItem({ sku: data.sku, quantity: 1, variant: selectedVariant }); toast.success("Added to cart"); }}>Add to cart</Button>
            <Link href="/shop/checkout"><Button variant="outline">Checkout</Button></Link>
            <Link href="/shop"><Button variant="outline">Continue shopping</Button></Link>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 p-3 text-xs text-zinc-300"><Shield className="mb-1 h-4 w-4 text-emerald-300" /> Unbranded lawful goods. No scraped photos.</div>
            <div className="rounded-xl border border-white/10 p-3 text-xs text-zinc-300"><Lock className="mb-1 h-4 w-4 text-cyan-300" /> Stripe TEST mode · crypto · SKY444T</div>
            <div className="rounded-xl border border-white/10 p-3 text-xs text-zinc-300"><Truck className="mb-1 h-4 w-4 text-amber-300" /> Admin fulfillment with tracking updates</div>
            <Link href="/shop/returns" className="rounded-xl border border-white/10 p-3 text-xs text-zinc-300"><RotateCcw className="mb-1 h-4 w-4 text-rose-300" /> 30-day returns policy</Link>
          </div>
        </div>
      </div>

      <div className="container mx-auto space-y-6 px-4 pb-10">
        <section className="rounded-2xl border border-white/10 bg-[#0b1016] p-5">
          <h2 className="font-semibold">Reviews</h2>
          {(data.reviews ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-zinc-500">No buyer reviews yet. Reviews open after a delivered order.</p>
          ) : data.reviews.map((review) => (
            <div key={review.id} className="mt-3 border-t border-white/10 pt-3 text-sm">
              <Badge className="border-amber-400/30 bg-amber-400/10 text-amber-200">{review.rating}/5</Badge>
              <p className="mt-2 text-zinc-300">{review.body}</p>
            </div>
          ))}
          {!isAuthenticated && <p className="mt-3 text-xs text-zinc-500">Sign in after delivery to leave a review.</p>}
        </section>
        <section>
          <h2 className="mb-3 font-semibold">Related products</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <Link key={item.sku} href={`/shop/product/${item.sku}`} className="rounded-2xl border border-white/10 bg-[#0b1016] p-3">
                <img src={item.image} alt={item.title} width={320} height={320} loading="lazy" className="mb-2 aspect-square w-full rounded-xl object-cover" />
                <div className="text-sm font-medium">{item.title}</div>
                <div className="font-mono text-xs text-cyan-300">{formatUsd(item.retailPriceCents)}</div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
