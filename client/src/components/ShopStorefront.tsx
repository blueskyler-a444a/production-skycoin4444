import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Input } from "@/components/ui/input";
import { formatUsd } from "@shared/super-shop-catalog";
import { DROPSHIP_CATEGORIES } from "@shared/dropship-catalog";
import { shopProductImage } from "@shared/shop-checkout";
import { ShopProductImage } from "@/components/ShopProductImage";
import { BundleCatalog, OriginalsCatalog } from "@/components/OriginalsAndBundles";

type SortId = "popular" | "price_asc" | "price_desc" | "newest";

const CHIPS = [
  { id: "all", label: "All" },
  { id: "bestsellers", label: "Best Sellers" },
  { id: "bags", label: "Bags" },
  { id: "lights", label: "Lights & Room Glow" },
  { id: "bundles", label: "Bundles" },
  { id: "originals", label: "Skycoin Originals" },
  ...DROPSHIP_CATEGORIES.filter((item) => item.id !== "bags" && item.id !== "lights").map((item) => ({ id: item.id, label: item.label })),
];

function ProductCard({ product }: { product: any }) {
  return (
    <Link href={`/shop/product/${product.sku}`} className="rounded-2xl border border-white/10 bg-[#0b1016] p-2">
      <ShopProductImage src={product.heroImage || product.image || shopProductImage(product.sku)} alt={product.title} width={320} height={320} className="aspect-square w-full rounded-xl object-cover" />
      <h3 className="mt-2 line-clamp-2 text-sm font-semibold">{product.title}</h3>
      <p className="mt-1 font-mono text-sm text-cyan-300">{product.priceFrom ? "from " : ""}{formatUsd(product.retailPriceCents)}</p>
      <div className="mt-1 flex flex-wrap gap-1">
        {product.bestSeller ? <span className="rounded-full bg-cyan-400/15 px-2 py-0.5 text-[10px] text-cyan-200">Best Seller</span> : null}
        {product.rating ? <span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-[10px] text-amber-200">{product.rating}★{product.reviews ? ` · ${product.reviews}` : ""}</span> : null}
        {product.sold ? <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-zinc-300">{product.sold} sold</span> : null}
        {product.freeShipping ? <span className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-[10px] text-emerald-200">Free shipping</span> : null}
      </div>
    </Link>
  );
}

export function ShopStorefront() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<SortId>("popular");
  const [maxPrice, setMaxPrice] = useState(20000);
  const catalogCategory = category === "all" || category === "bundles" || category === "originals" || category === "bestsellers" ? "all" : category;
  const catalog = trpc.dropship.catalog.useQuery({ query, category: catalogCategory });

  useEffect(() => {
    const next = new URLSearchParams(window.location.search).get("dept");
    if (next) setCategory(next);
  }, []);

  useEffect(() => {
    const next = new URLSearchParams(window.location.search).get("dept");
    if (!next || catalog.isLoading) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      const section = document.getElementById("shop-storefront");
      const top = section?.getBoundingClientRect().top ?? 9999;
      if (top < 0 || top > 160) section?.scrollIntoView({ block: "start" });
      tries += 1;
      if (tries >= 8) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [catalog.isLoading, catalog.data]);

  const products = useMemo(() => {
    const rows = [...(catalog.data?.products ?? [])] as any[];
    const filtered = rows.filter((item) => item.retailPriceCents <= maxPrice && (category !== "bestsellers" || item.bestSeller));
    filtered.sort((a, b) => {
      if (category === "bestsellers") return (b.sold ?? 0) - (a.sold ?? 0);
      if (sort === "price_asc") return a.retailPriceCents - b.retailPriceCents;
      if (sort === "price_desc") return b.retailPriceCents - a.retailPriceCents;
      if (sort === "newest") return String(b.sku).localeCompare(String(a.sku));
      return (b.sold ?? b.stock ?? 0) - (a.sold ?? a.stock ?? 0);
    });
    return filtered;
  }, [catalog.data?.products, maxPrice, sort, category]);

  const bestSellers = useMemo(() => {
    return [...(catalog.data?.products ?? [])]
      .filter((item: any) => item.bestSeller && item.retailPriceCents <= maxPrice)
      .sort((a: any, b: any) => (b.sold ?? 0) - (a.sold ?? 0));
  }, [catalog.data?.products, maxPrice]);

  const showBestSellerRail = category === "all" && !query.trim() && bestSellers.length > 0;

  return (
    <section id="shop-storefront" className="space-y-4 overflow-x-hidden" data-testid="shop-storefront">
      <div className="rounded-2xl border border-cyan-500/20 bg-[#0b1016] p-4">
        <p className="font-mono text-[11px] tracking-[0.3em] text-cyan-400">SUPER SHOP</p>
        <h2 className="mt-1 text-2xl font-black">Shop bags, lights, and everyday goods</h2>
        <p className="mt-2 text-sm text-zinc-400">Unbranded listings only. Card checkout stays in Stripe TEST mode. SKY444T and crypto remain available at checkout.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search the shop" className="border-cyan-500/20 bg-black/40" />
          <select value={sort} onChange={(event) => setSort(event.target.value as SortId)} className="rounded-md border border-white/10 bg-black/40 px-3 py-2 text-sm">
            <option value="popular">Popular</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="newest">Newest</option>
          </select>
          <label className="text-xs text-zinc-400">
            Max price {formatUsd(maxPrice)}
            <input type="range" min={500} max={20000} step={100} value={maxPrice} onChange={(event) => setMaxPrice(Number(event.target.value))} className="mt-1 w-full" />
          </label>
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {CHIPS.map((chip) => (
            <button key={chip.id} onClick={() => setCategory(chip.id)} className={`whitespace-nowrap rounded-full border px-3 py-1 font-mono text-xs ${category === chip.id ? "border-cyan-400 bg-cyan-400/10 text-cyan-200" : "border-white/10 text-zinc-400"}`}>
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {category === "originals" ? <OriginalsCatalog /> : null}
      {category === "bundles" ? <BundleCatalog /> : null}

      {showBestSellerRail ? (
        <section className="space-y-3" data-testid="shop-best-sellers">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] tracking-[0.25em] text-cyan-400">BEST SELLERS</p>
              <h3 className="text-lg font-black">Sorted by DHgate sold count</h3>
            </div>
            <button type="button" onClick={() => setCategory("bestsellers")} className="font-mono text-xs text-cyan-300">See all</button>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {bestSellers.slice(0, 8).map((product: any) => <ProductCard key={`best-${product.sku}`} product={product} />)}
          </div>
        </section>
      ) : null}

      {category !== "originals" && category !== "bundles" && (
        catalog.isLoading ? (
          <div className="grid grid-cols-2 gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-56 animate-pulse rounded-2xl bg-white/5" />)}</div>
        ) : (
          <div className="space-y-3">
            {category === "bestsellers" ? (
              <div data-testid="shop-best-sellers">
                <p className="font-mono text-[11px] tracking-[0.25em] text-cyan-400">BEST SELLERS</p>
                <h3 className="text-lg font-black">Sorted by DHgate sold count</h3>
              </div>
            ) : null}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3" data-testid="shop-product-grid">
              {products.map((product) => <ProductCard key={product.sku} product={product} />)}
            </div>
          </div>
        )
      )}

      <div className="grid gap-2 rounded-2xl border border-white/10 p-3 text-xs text-zinc-300 sm:grid-cols-3" data-testid="shop-trust-strip">
        <p>Secure checkout</p>
        <p>Stripe TEST mode only</p>
        <p>Crypto and SKY444T options at checkout</p>
      </div>
    </section>
  );
}
