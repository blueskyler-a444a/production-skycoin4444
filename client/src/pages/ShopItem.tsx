import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { formatUsd } from "@shared/super-shop-catalog";
import { DROPSHIP_MARKUP_PERCENT } from "@shared/dropship-catalog";

export default function ShopItem() {
  const [, params] = useRoute("/shop/item/:sku");
  const sku = params?.sku ?? "";
  const catalog = trpc.dropship.catalog.useQuery({});
  const product = (catalog.data?.products ?? []).find((item: any) => item.sku === sku) as any;

  if (catalog.isLoading) return <div className="p-4 text-sm text-zinc-400">Loading listing…</div>;
  if (!product) {
    return (
      <div className="mx-auto max-w-lg space-y-3 p-4">
        <p>That dropship listing is not in the catalog.</p>
        <Link href="/shop" className="text-cyan-300 underline">Back to shop</Link>
      </div>
    );
  }

  const images = product.images ?? [];
  return (
    <div className="mx-auto max-w-3xl space-y-4 overflow-x-hidden px-3 py-4" data-testid="shop-item-page">
      <Link href="/shop" className="text-sm text-cyan-300 underline">Back to shop</Link>
      <p className="font-mono text-[11px] text-cyan-400">{product.sku} · +{DROPSHIP_MARKUP_PERCENT}% dropship</p>
      <h1 className="text-2xl font-bold">{product.title}</h1>
      {images.length > 0 ? (
        <div className="space-y-3">
          <img
            src={images[0].lg || images[0].md}
            srcSet={`${images[0].sm} 320w, ${images[0].md} 640w, ${images[0].lg} 1200w`}
            sizes="(max-width: 390px) 100vw, 720px"
            alt={product.title}
            className="w-full rounded-2xl border border-white/10 object-cover"
            loading="lazy"
          />
          <div className="grid grid-cols-3 gap-2">
            {images.slice(1).map((image: any) => (
              <img key={image.md} src={image.sm} alt="" className="h-24 w-full rounded-xl object-cover" loading="lazy" />
            ))}
          </div>
          {product.imageAttribution && <p className="text-[11px] text-zinc-500">{product.imageAttribution}</p>}
        </div>
      ) : (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-white/10 bg-black/30">
          <div className="text-center">
            <div className="font-mono text-3xl font-black" style={{ color: product.accent }}>{product.glyph}</div>
            <p className="mt-2 max-w-sm px-4 text-xs text-zinc-400">
              Real listing photos appear here after an admin imports the exact DHgate product page or uploads the supplier photos. Placeholder glyphs stay until then.
            </p>
          </div>
        </div>
      )}
      <p className="text-sm leading-6 text-zinc-300">{product.description}</p>
      <p className="font-mono text-cyan-300">{formatUsd(product.retailPriceCents)} · {product.sky444tPrice} SKY444T</p>
      <p className="text-xs text-zinc-500">Checkout stays on the shop card flow. Paid orders route to /admin with the original DHgate link.</p>
    </div>
  );
}
