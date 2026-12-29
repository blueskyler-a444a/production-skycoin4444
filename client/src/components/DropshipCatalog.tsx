import { useMemo, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { DROPSHIP_CATEGORIES, DROPSHIP_MARKUP_PERCENT } from "@shared/dropship-catalog";
import { formatUsd } from "@shared/super-shop-catalog";
import { SKY444T_UTILITY_CREDIT_USD } from "@shared/sky444t-treasury";
import { useModalLock } from "@/lib/modalLock";
import { MemePaymentPanel } from "@/components/MemePaymentPanel";
import { useShopCart } from "@/hooks/useShopCart";
import { shopProductImage } from "@shared/shop-checkout";
import { ShopProductImage } from "@/components/ShopProductImage";

const METHOD_COPY = {
  sky444t: { label: "SKY444T", detail: "Spend in-app utility credits at $0.44 each. $0 cash-out." },
  stripe: { label: "Stripe", detail: "Card checkout in sandbox/test mode when the financial flag is on." },
  crypto: { label: "Crypto", detail: "ETH, DOGE, TRUMP, or USDC. Admin verifies the tx hash before fulfillment." },
} as const;

export function DropshipCatalog() {
  const { isAuthenticated, user } = useAuth();
  const shopCart = useShopCart();
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"featured" | "price_asc" | "price_desc">("featured");
  const [sku, setSku] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "sky444t" | "crypto">("sky444t");
  const [cryptoToken, setCryptoToken] = useState<"ETH" | "DOGE" | "TRUMP" | "USDC">("USDC");
  const [txHash, setTxHash] = useState("");
  const [memePayId, setMemePayId] = useState<string | null>(null);
  const [shipping, setShipping] = useState({ name: "", line1: "", city: "", region: "", postal: "", country: "US" });
  const catalog = trpc.dropship.catalog.useQuery({ query, category });
  const catalogOverview = trpc.dropship.catalog.useQuery({ query: "", category: "all" });
  const quote = trpc.dropship.quoteCrypto.useQuery(
    { sku: sku ?? "", quantity: 1, token: cryptoToken },
    { enabled: Boolean(sku) && paymentMethod === "crypto" },
  );
  const checkout = trpc.dropship.checkout.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(result.message);
        if ("url" in result && result.url) window.location.href = result.url;
        if ("memePayment" in result && result.memePayment?.publicId) {
          setMemePayId(result.memePayment.publicId);
          return;
        }
        setSku(null);
      }
    },
  });
  const products = useMemo(() => {
    const rows = [...(catalog.data?.products ?? [])];
    if (sort === "price_asc") rows.sort((a, b) => a.retailPriceCents - b.retailPriceCents);
    if (sort === "price_desc") rows.sort((a, b) => b.retailPriceCents - a.retailPriceCents);
    return rows;
  }, [catalog.data?.products, sort]);
  const selected = useMemo(() => products.find((item) => item.sku === sku) ?? null, [products, sku]);
  const sandbox = catalog.data?.financialSandboxEnabled ?? false;
  useModalLock(Boolean(selected));

  return (
    <section className="space-y-4 overflow-x-hidden rounded-2xl border border-cyan-500/20 bg-[#0b1016] p-4 sm:p-5">
      <div>
        <p className="font-mono text-[11px] tracking-[0.3em] text-cyan-400">DHGATE FASHION · CURATED IMPORTS</p>
        <h2 className="mt-1 text-2xl font-bold">Fashion & accessories</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400">
          Browse one fashion storefront for belts, shoes, pants, shirts, watches, bags, and accessories. Counts below are imported catalog leads—not confirmed stock. Supplier prices, variants, shipping, and availability must be checked on the exact listing before any sale or fulfillment.
          Displayed reference prices include a modeled +{DROPSHIP_MARKUP_PERCENT}% markup. SKY444T remains an in-app utility credit, not cash.
        </p>
      </div>
      <div className="flex flex-col gap-3 md:flex-row">
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search dropship SKU or title" className="border-cyan-500/20 bg-black/40 font-mono" />
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="rounded-md border border-cyan-500/20 bg-black/40 px-3 py-2 font-mono text-sm">
          <option value="featured">Featured</option>
          <option value="price_asc">Price ↑</option>
          <option value="price_desc">Price ↓</option>
        </select>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button onClick={() => setCategory("all")} className={`whitespace-nowrap rounded-full border px-3 py-1 font-mono text-xs ${category === "all" ? "border-cyan-400 bg-cyan-400/10 text-cyan-200" : "border-white/10 text-zinc-400"}`}>All</button>
        {DROPSHIP_CATEGORIES.map((item) => {
          const count = catalogOverview.data?.products.filter((product) => product.category === item.id).length;
          return (
            <button key={item.id} onClick={() => setCategory(item.id)} className={`whitespace-nowrap rounded-full border px-3 py-1 font-mono text-xs ${category === item.id ? "border-cyan-400 bg-cyan-400/10 text-cyan-200" : "border-white/10 text-zinc-400"}`}>
              {item.label}{count === undefined ? "" : ` · ${count}`}
            </button>
          );
        })}
      </div>
      <div aria-label="Fashion category availability" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {DROPSHIP_CATEGORIES.map((item) => {
          const count = catalogOverview.data?.products.filter((product) => product.category === item.id).length;
          const hasImports = count !== undefined && count > 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              aria-pressed={category === item.id}
              className={`rounded-xl border p-3 text-left transition-colors ${category === item.id ? "border-cyan-400 bg-cyan-400/10" : "border-white/10 bg-black/20 hover:border-cyan-400/40"}`}
            >
              <span className="block text-sm font-semibold text-zinc-100">{item.label}</span>
              <span className={`mt-1 block font-mono text-xs ${hasImports ? "text-cyan-300" : "text-zinc-500"}`}>
                {count === undefined ? "Checking catalog…" : hasImports ? `${count} imported ${count === 1 ? "listing" : "listings"}` : "Sourcing needed"}
              </span>
              <span className="mt-1 block text-[10px] text-zinc-500">Supplier stock unconfirmed</span>
            </button>
          );
        })}
      </div>
      {catalogOverview.isError && (
        <p role="status" className="text-xs text-amber-200">Category counts are temporarily unavailable; retry the catalog to refresh them.</p>
      )}
      {catalog.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-44 animate-pulse rounded-2xl bg-white/5" />)}</div>
      ) : catalog.isError ? (
        <div role="alert" className="rounded-2xl border border-amber-400/30 p-6 text-sm text-amber-200">
          Marketplace listings could not be loaded. No inventory status is available until the catalog request succeeds.
          <Button variant="outline" className="ml-3 mt-3" onClick={() => catalog.refetch()}>Retry catalog</Button>
        </div>
      ) : products.length === 0 ? (
        <p className="rounded-2xl border border-white/10 p-6 text-sm text-zinc-400">No verified DHgate imports in this category yet. We will not display placeholder products or estimated listings.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <button key={product.sku} onClick={() => setSku(product.sku)} className="rounded-2xl border border-white/10 bg-black/30 p-4 text-left hover:border-cyan-400/40">
              <ShopProductImage
                src={(product as any).heroImage || shopProductImage(product.sku)}
                alt={product.title}
                width={320}
                height={320}
                className="mb-3 aspect-square w-full rounded-xl object-cover"
              />
              <Link href={`/shop/product/${product.sku}`} className="mb-2 inline-block text-[11px] text-cyan-300 underline" onClick={(event) => event.stopPropagation()}>Open listing photos</Link>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-[10px] text-cyan-400">{product.sku} · {product.category}</div>
                <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 font-mono text-[10px] text-amber-200">Supplier check required</span>
              </div>
              <h3 className="mt-1 font-semibold">{product.title}</h3>
              <p className="mt-2 line-clamp-2 text-xs text-zinc-400">{product.description}</p>
              <p className="mt-3 font-mono text-sm text-cyan-300">{formatUsd(product.retailPriceCents)} · {product.sky444tPrice} SKY444T</p>
              <p className="mt-1 text-[11px] text-zinc-500">Reference utility-credit amount · stock and final supplier price unconfirmed</p>
            </button>
          ))}
        </div>
      )}
      <p className="text-xs text-zinc-500">Need more SKY444T? <Link href="/token-store" className="text-cyan-300 underline">Open the utility credit store</Link>.</p>
      {!sandbox && <p className="text-xs text-amber-300">Dropship checkout stays fail-closed while ENABLE_FINANCIAL_FEATURES is false.</p>}

      {selected && (
        <div className="fixed inset-0 z-[140] flex items-end justify-center bg-black/80 p-3 pb-6 sm:items-center sm:p-4" onClick={() => setSku(null)}>
          <div className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-cyan-500/20 bg-[#0b1016]" onClick={(e) => e.stopPropagation()}>
            <div className="space-y-3 overflow-y-auto p-4 sm:p-5">
            <h3 className="text-2xl font-bold">{selected.title}</h3>
            <p className="text-sm text-zinc-400">{selected.description}</p>
            <p className="font-mono text-cyan-300">{formatUsd(selected.retailPriceCents)} · {selected.sky444tPrice} SKY444T at $0.44 utility value</p>
            <p className="font-mono text-[11px] text-amber-200">Includes +{DROPSHIP_MARKUP_PERCENT}% markup. Supplier cost stays hidden. Availability and final supplier price must be confirmed before fulfillment.</p>
            <a href={selected.supplierUrl} target="_blank" rel="noreferrer" className="inline-flex text-sm text-cyan-300 underline">Check exact DHgate supplier listing</a>
            <div className="grid gap-2 sm:grid-cols-2">
              {([
                ["name", "Full name"],
                ["line1", "Address line 1"],
                ["city", "City"],
                ["region", "State / region"],
                ["postal", "Postal code"],
                ["country", "Country"],
              ] as const).map(([field, label]) => (
                <label key={field} className="space-y-1 text-xs text-zinc-400">
                  <span>{label}</span>
                  <Input value={shipping[field]} onChange={(e) => setShipping({ ...shipping, [field]: e.target.value })} placeholder={label} />
                </label>
              ))}
            </div>
            <div>
              <p className="mb-2 font-mono text-[10px] tracking-[0.2em] text-cyan-300">3-METHOD CHECKOUT</p>
              <div className="grid gap-2">
                {(["sky444t", "stripe", "crypto"] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-xl border px-3 py-2 text-left ${paymentMethod === method ? "border-cyan-400 bg-cyan-400/10" : "border-white/10"}`}
                  >
                    <div className="text-sm font-medium text-white">{METHOD_COPY[method].label}</div>
                    <div className="text-xs text-zinc-400">{METHOD_COPY[method].detail}</div>
                  </button>
                ))}
              </div>
            </div>
            {paymentMethod === "crypto" && (
              <div className="space-y-2 rounded-xl border border-white/10 p-3 text-xs">
                <p className="break-all">Send to {catalog.data?.receivingWallet}</p>
                <select value={cryptoToken} onChange={(e) => setCryptoToken(e.target.value as typeof cryptoToken)} className="w-full rounded-md border border-white/10 bg-black/40 px-3 py-2">
                  <option value="USDC">USDC</option>
                  <option value="ETH">ETH</option>
                  {catalog.data?.memePayments?.doge ? <option value="DOGE">DOGE</option> : null}
                  {catalog.data?.memePayments?.trump ? <option value="TRUMP">TRUMP</option> : null}
                </select>
                {cryptoToken === "DOGE" || cryptoToken === "TRUMP" ? (
                  <p className="text-zinc-400">A 15-minute locked quote, receive address, and QR appear after checkout. On-chain confirmation is automatic.</p>
                ) : (
                  <>
                    <p className="font-mono">Quoted amount: {quote.data?.quotedAmount ?? "…"} {cryptoToken}</p>
                    <Input value={txHash} onChange={(e) => setTxHash(e.target.value)} placeholder="0x transaction hash" className="font-mono" />
                  </>
                )}
                {memePayId ? <MemePaymentPanel publicId={memePayId} /> : null}
              </div>
            )}
            {!isAuthenticated && <p className="text-xs text-zinc-400">Guest checkout is available from the cart with an email. SKY444T still needs a signed-in balance.</p>}
            </div>
            <div className="flex flex-wrap gap-2 border-t border-white/10 bg-[#0b1016] p-4">
              <Button variant="outline" onClick={() => { shopCart.addItem({ sku: selected.sku, quantity: 1 }); toast.success("Added to cart"); }}>Add to cart</Button>
              <Button
                disabled={!isAuthenticated || !sandbox || checkout.isPending}
                onClick={() => checkout.mutate({
                  sku: selected.sku,
                  quantity: 1,
                  paymentMethod,
                  shipping: { ...shipping, name: shipping.name || user?.name || "Buyer" },
                  cryptoToken,
                  cryptoTxHash: txHash || undefined,
                })}
              >
                {sandbox ? `Checkout dropship order · ${METHOD_COPY[paymentMethod].label}` : "Checkout fail-closed"}
              </Button>
              <Button variant="outline" onClick={() => setSku(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
