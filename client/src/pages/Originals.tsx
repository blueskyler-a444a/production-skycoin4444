import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { FeatureStatusBadge } from "@/components/FeatureStatusBadge";
import { shopProductImage } from "@shared/shop-checkout";
import { SUPER_SHOP_CATALOG } from "@shared/super-shop-catalog";

export default function Originals() {
  const catalog = trpc.ecosystemPillars.shopCatalog.useQuery({ category: "all", sort: "featured" });
  const originals = (catalog.data?.products ?? SUPER_SHOP_CATALOG).filter((product) =>
    product.tags?.some((tag) => /original|skycoin|founder/i.test(tag)) || product.sku.startsWith("SS-"),
  );

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8" data-testid="originals-page">
      <div className="mb-4 flex items-center gap-2">
        <h1 className="text-3xl font-black text-white">Skycoin Originals</h1>
        <FeatureStatusBadge idOrHref="originals" />
      </div>
      <p className="mb-6 text-sm text-slate-300">
        Originals are listed from the current Super Shop catalog. Prices are the shop prices. This page does not invent inventory.
      </p>
      {catalog.isError && (
        <p className="mb-4 text-sm text-amber-200">
          Originals could not load from the catalog.
          <button type="button" className="ml-2 underline" onClick={() => { void catalog.refetch(); }}>Retry</button>
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {originals.slice(0, 12).map((product) => (
          <Link key={product.sku} href={`/shop/product/${product.sku}`}>
            <article className="rounded-2xl border border-white/10 bg-black/30 p-3">
              <img
                src={shopProductImage(product.sku)}
                alt={product.title}
                width={320}
                height={240}
                loading="lazy"
                decoding="async"
                className="mb-3 h-36 w-full rounded-xl object-cover"
              />
              <h2 className="font-semibold text-white">{product.title}</h2>
              <p className="text-xs text-slate-400">{product.sku}</p>
            </article>
          </Link>
        ))}
      </div>
    </div>
  );
}
