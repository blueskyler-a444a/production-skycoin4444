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
import { getShopImport, upgradeDhresourceImage } from "@shared/dhgate-shop-imports";
import { readRecentlyViewed, rememberViewed, toggleLocalWishlist, readLocalWishlist } from "@/lib/shopLocal";
import { shopProductImage } from "@shared/shop-checkout";
import { ShopProductImage } from "@/components/ShopProductImage";

export default function ShopProduct() {
  const [, params] = useRoute("/shop/product/:sku");
  const sku = params?.sku ?? "";
  const product = trpc.shopCheckout.product.useQuery({ sku }, { enabled: Boolean(sku) });
  const { addItem } = useShopCart();
  const { isAuthenticated } = useAuth();
  const addWishlist = trpc.wishlist.add.useMutation();
  const [variant, setVariant] = useState("");
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);
  const [wish, setWish] = useState<string[]>([]);
  const data = product.data;
  const imported = getShopImport(sku);
  const selectedVariant = variant || data?.variants[0] || "";
  const gallery = useMemo(() => {
    if (imported) {
      return [
        imported.gallery[0],
        upgradeDhresourceImage(imported.sourceImageUrl, "800x800"),
        imported.gallery[1],
      ];
    }
    return data?.gallery ?? [];
  }, [data?.gallery, imported]);

  useEffect(() => {
    setVariant("");
    setActive(0);
    setQty(1);
    if (sku) rememberViewed(sku);
    setWish(readLocalWishlist());
  }, [sku]);

  const related = useMemo(() => data?.related ?? [], [data]);
  const recent = readRecentlyViewed().filter((item) => item !== sku).slice(0, 4);

  if (product.isLoading) return <div className="cyber-shell min-h-screen p-6"><div className="h-72 animate-pulse rounded-2xl bg-white/5" /></div>;
  if (product.isError) return (
    <div role="alert" className="cyber-shell min-h-screen p-6 text-amber-200">
      This product could not load.
      <button type="button" className="ml-2 text-cyan-300 underline" onClick={() => product.refetch()}>Retry</button>
    </div>
  );
  if (!data) return <div className="cyber-shell min-h-screen p-6 text-zinc-300">This Super Shop listing is unavailable. <Link href="/shop" className="text-cyan-300 underline">Back to shop</Link></div>;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: data.title,
    sku: data.sku,
    description: data.description,
    image: gallery[0] ?? data.image,
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      price: (data.retailPriceCents / 100).toFixed(2),
      availability: data.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-zinc-100">
      <title>{`${data.title} · Super Shop · SKYCOIN4444`}</title>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="container mx-auto grid gap-6 px-4 py-6 lg:grid-cols-2">
        <div>
          <ShopProductImage
            src={gallery[active] ?? data.image}
            alt={data.title}
            width={640}
            height={640}
            className="aspect-square w-full rounded-2xl border border-white/10 object-cover"
            loading="lazy"
          />
          <div className="mt-3 flex gap-2 overflow-x-auto">
            {gallery.map((src, index) => (
              <button key={`${src}-${index}`} type="button" onClick={() => setActive(index)} className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border ${active === index ? "border-cyan-400" : "border-white/10"}`}>
                <ShopProductImage src={src} alt="" width={64} height={64} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <p className="font-mono text-[11px] tracking-[0.25em] text-cyan-400">{data.sku} · {data.kind === "dropship" ? "+44% dropship" : "Super Shop"}</p>
          {imported ? <p className="text-xs text-zinc-400">Supplier {imported.supplierStore}{imported.supplierStoreId ? ` · store ${imported.supplierStoreId}` : ""}{imported.sellerFeedbackPercent != null ? ` · ${imported.sellerFeedbackPercent}% feedback` : ""} · SKU {imported.sku} · stock {data.stock ?? 25}</p> : <p className="text-xs text-zinc-400">SKU {data.sku} · stock {data.stock ?? "—"}</p>}
          <h1 className="text-3xl font-black">{data.title}</h1>
          <p className="text-sm leading-6 text-zinc-400">{data.description}</p>
          <p className="font-mono text-xl text-cyan-300">{imported?.priceFrom ? "from " : ""}{formatUsd(data.retailPriceCents)} · {data.sky444tPrice} SKY444T</p>
          <div className="flex flex-wrap gap-1">
            {imported?.rating ? <Badge className="border-amber-400/30 bg-amber-400/10 text-amber-200">{imported.rating}★ · {imported.reviews ?? 0} reviews</Badge> : null}
            {imported?.sold ? <Badge className="border-white/10 bg-white/5 text-zinc-300">{imported.sold} sold</Badge> : null}
            {imported?.freeShipping ? <Badge className="border-emerald-400/30 bg-emerald-400/10 text-emerald-200">Free shipping</Badge> : null}
          </div>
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
          <label className="block text-xs text-zinc-400">
            Quantity
            <input type="number" min={1} max={Math.max(1, Math.min(10, data.stock ?? 10))} value={qty} onChange={(event) => setQty(Math.max(1, Math.min(Math.max(1, Math.min(10, data.stock ?? 10)), Number(event.target.value) || 1)))} className="mt-1 w-20 rounded-md border border-white/10 bg-black/40 px-2 py-1" />
          </label>
          <p className="text-xs text-zinc-400">US shipping estimate: free over $50, otherwise $4.44. Typical delivery note: 10–20 days after the supplier ships. Admin confirms tracking.</p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={data.stock <= 0} onClick={() => { addItem({ sku: data.sku, quantity: qty, variant: selectedVariant }); toast.success("Added to cart"); }}>
              {data.stock <= 0 ? "Out of stock" : "Add to cart"}
            </Button>
            <Button variant="outline" onClick={() => {
              const nextWish = toggleLocalWishlist(data.sku);
              setWish(nextWish);
              if (isAuthenticated) addWishlist.mutate({ sku: data.sku });
              toast.success(nextWish.includes(data.sku) ? "Saved to wishlist" : "Removed from wishlist");
            }}>{wish.includes(data.sku) ? "Wishlisted" : "Wishlist"}</Button>
            <Link href="/shop/checkout"><Button variant="outline">Checkout</Button></Link>
            <Link href="/shop"><Button variant="outline">Continue shopping</Button></Link>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 p-3 text-xs text-zinc-300"><Shield className="mb-1 h-4 w-4 text-emerald-300" /> Unbranded lawful goods with supplier listing photos.</div>
            <div className="rounded-xl border border-white/10 p-3 text-xs text-zinc-300"><Lock className="mb-1 h-4 w-4 text-cyan-300" /> Stripe TEST mode · crypto · SKY444T</div>
            <div className="rounded-xl border border-white/10 p-3 text-xs text-zinc-300"><Truck className="mb-1 h-4 w-4 text-amber-300" /> Delivery timing is an estimate until tracking is posted</div>
            <Link href="/shop/returns" className="rounded-xl border border-white/10 p-3 text-xs text-zinc-300"><RotateCcw className="mb-1 h-4 w-4 text-rose-300" /> 30-day returns policy</Link>
          </div>
        </div>
      </div>

      <div className="container mx-auto space-y-6 px-4 pb-10">
        <section>
          <h2 className="mb-3 font-semibold">You might also like</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {related.map((item) => (
              <Link key={item.sku} href={`/shop/product/${item.sku}`} className="rounded-2xl border border-white/10 bg-[#0b1016] p-3">
                <ShopProductImage src={item.image} alt={item.title} width={320} height={320} className="mb-2 aspect-square w-full rounded-xl object-cover" />
                <div className="text-sm font-medium">{item.title}</div>
                <div className="font-mono text-xs text-cyan-300">{formatUsd(item.retailPriceCents)}</div>
              </Link>
            ))}
          </div>
        </section>
        {related[0] && (
          <section className="rounded-2xl border border-white/10 p-4">
            <h2 className="font-semibold">Frequently bought together</h2>
            <p className="mt-2 text-sm text-zinc-400">{data.title} + {related[0].title}</p>
            <Button className="mt-3" size="sm" onClick={() => {
              addItem({ sku: data.sku, quantity: 1, variant: selectedVariant });
              addItem({ sku: related[0].sku, quantity: 1 });
              toast.success("Added both items");
            }}>Add both to cart</Button>
          </section>
        )}
        {recent.length > 0 && (
          <section>
            <h2 className="mb-3 font-semibold">Recently viewed</h2>
            <div className="flex gap-2 overflow-x-auto">
              {recent.map((item) => (
                <Link key={item} href={`/shop/product/${item}`} className="w-24 shrink-0">
                  <ShopProductImage src={shopProductImage(item)} alt="" width={96} height={96} className="aspect-square w-full rounded-xl object-cover" />
                </Link>
              ))}
            </div>
          </section>
        )}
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
        </section>
      </div>
    </div>
  );
}
