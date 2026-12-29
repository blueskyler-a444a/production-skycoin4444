import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Sky444tTreasuryBanner } from "@/components/Sky444tTreasuryBanner";
import { formatUsd, type SuperShopProduct, type SuperShopSort } from "@shared/super-shop-catalog";
import { sky444tShopPrice } from "@shared/sky444t-treasury";
import { modeledShopImpactLabel } from "@shared/charity-full-circle";
import { Search, Shield, ShoppingCart, Lock, Star } from "lucide-react";
import { MobileSection } from "@/components/MobileSection";

import { ONBOARDING_SHOP_KEY, emitRewardBurst, markOnboardingFlag } from "@/lib/rewardFx";
import { useModalLock } from "@/lib/modalLock";
import { GuestBrowseCta } from "@/components/GuestBrowseCta";
import { RoundUpToggle } from "@/components/RoundUpToggle";
import { MemePaymentPanel } from "@/components/MemePaymentPanel";
import { MemeCoinDisclaimer } from "@/components/MemeCoinDisclaimer";
import { BundleCatalog, OriginalsCatalog } from "@/components/OriginalsAndBundles";
import { ShopStorefront } from "@/components/ShopStorefront";
import { ShopCartDrawer } from "@/components/ShopCartDrawer";
import { useShopCart } from "@/hooks/useShopCart";
import { shopProductImage } from "@shared/shop-checkout";
import { ShopProductImage } from "@/components/ShopProductImage";

const DropshipCatalog = lazy(() => import("@/components/DropshipCatalog").then((mod) => ({ default: mod.DropshipCatalog })));
const FlashDropsGroupBuyPanel = lazy(() => import("@/components/FlashDropsGroupBuyPanel").then((mod) => ({ default: mod.FlashDropsGroupBuyPanel })));
const WishlistPanel = lazy(() => import("@/components/WishlistPanel").then((mod) => ({ default: mod.WishlistPanel })));

const SHOP_CATEGORIES = [
  { id: "all", label: "All products" },
  { id: "clothing-accessories", label: "Clothing & accessories" },
  { id: "shoes-bags", label: "Shoes & bags" },
  { id: "technology", label: "Technology" },
  { id: "other-products", label: "Other products" },
] as const;

type ShopCategoryId = (typeof SHOP_CATEGORIES)[number]["id"];

function shopCategoryForProduct(product: SuperShopProduct): Exclude<ShopCategoryId, "all"> {
  if (["security-hardware", "privacy-gear", "encrypted-tools"].includes(product.category)) return "technology";
  return "other-products";
}

export default function Marketplace() {
  const { isAuthenticated, user } = useAuth();
  const shopCart = useShopCart();
  const addWishlist = trpc.wishlist.add.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(result.alreadyAdded ? "Already on your wishlist" : "Added to wishlist");
    },
  });
  const saveShipping = trpc.wishlist.saveShipping.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("Private shipping saved. Buyers never see this address.");
    },
  });
  const [shipping, setShipping] = useState({ shippingName: "", shippingLine1: "", shippingCity: "", shippingRegion: "", shippingPostal: "", shippingCountry: "US" });
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ShopCategoryId>("all");
  const [sort, setSort] = useState<SuperShopSort>("featured");
  useEffect(() => {
    const next = new URLSearchParams(window.location.search).get("category");
    if (next && SHOP_CATEGORIES.some((item) => item.id === next)) setCategory(next as ShopCategoryId);
  }, []);
  const [selected, setSelected] = useState<SuperShopProduct | null>(null);
  const [visibleCount, setVisibleCount] = useState(4);
  useEffect(() => {
    setVisibleCount(4);
  }, [query, category, sort]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutNote, setCheckoutNote] = useState("");
  const [memePayId, setMemePayId] = useState<string | null>(null);
  const memeOptions = trpc.memeCoins.paymentOptions.useQuery();
  const memeCheckout = trpc.memeCoins.checkoutShop.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        setMemePayId(result.payment.publicId);
        toast.success("Meme-coin quote locked for 15 minutes.");
      }
    },
  });
  const catalog = trpc.ecosystemPillars.shopCatalog.useQuery({ query, category: "all", sort });
  const economy = trpc.economyProfitability.marketplace.useQuery();
  const cart = trpc.ecosystemPillars.cart.useQuery(undefined, { enabled: isAuthenticated });
  const treasury = trpc.ecosystemPillars.treasury.useQuery();
  const addToCart = trpc.ecosystemPillars.addToCart.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Added to sandbox cart");
        cart.refetch();
        setCartOpen(true);
      }
    },
  });
  const checkout = trpc.ecosystemPillars.checkout.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(`${result.message} · +${result.xpAwarded ?? 15} XP`);
        emitRewardBurst({ xp: result.xpAwarded ?? 15, sky444t: result.totalSky444t, label: "Super Shop" });
        setCheckoutNote(`Sandbox checkout confirmed. ${result.totalSky444t} SKY444T recorded. +${result.xpAwarded ?? 15} XP.`);
        cart.refetch();
        treasury.refetch();
      }
    },
  });
  const grant = trpc.ecosystemPillars.grantStarter.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(result.alreadyGranted ? "Starter grant already claimed" : `Granted ${result.amount} SKY444T`);
        treasury.refetch();
      }
    },
  });

  useEffect(() => {
    markOnboardingFlag(ONBOARDING_SHOP_KEY);
  }, []);
  useModalLock(Boolean(selected) || cartOpen);

  const allProducts = catalog.data?.products ?? [];
  const products = useMemo(
    () => category === "all" ? allProducts : allProducts.filter((product) => shopCategoryForProduct(product) === category),
    [allProducts, category],
  );
  const sandbox = catalog.data?.financialSandboxEnabled ?? false;
  const cartCount = useMemo(() => cart.data?.items.length ?? 0, [cart.data]);
  const flashDrop = useMemo(() => {
    if (products.length === 0) return null;
    return products[Math.floor(Date.now() / 3_600_000) % products.length];
  }, [products]);
  const rarityFor = (product: SuperShopProduct) => {
    if (product.tags.some((tag) => /founder/i.test(tag)) || (product.featured && product.trustScore >= 98)) return "FOUNDER";
    if (product.trustScore >= 96) return "CYBER";
    if (product.trustScore >= 93) return "RARE";
    return "COMMON";
  };

  return (
    <div className="cyber-shell page-shell-safe min-h-screen overflow-x-hidden text-zinc-100">
      <div className="border-b border-cyan-500/10 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.12),transparent_55%)]">
        <div className="container mx-auto px-4 py-4 sm:py-10">
          <p className="font-mono text-[11px] tracking-[0.3em] text-cyan-400">ECOSYSTEM SUPER SHOP</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Cyber-noir catalog</h1>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <GuestBrowseCta surface="shop" />
            <Button size="sm" variant="outline" onClick={() => setCartOpen(true)} data-testid="open-shop-cart">Cart drawer</Button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/shop/cart" className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-3 py-1 font-mono text-xs text-cyan-200">Cart ({shopCart.count})</Link>
            <Link href="/shop/checkout" className="rounded-full border border-white/10 px-3 py-1 font-mono text-xs text-zinc-300">Checkout</Link>
            <Link href="/orders" className="rounded-full border border-white/10 px-3 py-1 font-mono text-xs text-zinc-300">Orders</Link>
            <Link href="/shop/returns" className="rounded-full border border-white/10 px-3 py-1 font-mono text-xs text-zinc-300">Returns</Link>
          </div>
          <div className="mt-4 flex flex-row gap-2 md:gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-500/70" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search SKU, vendor, or tag" className="border-cyan-500/20 bg-black/40 pl-9 font-mono" />
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value as SuperShopSort)} className="max-w-[7.5rem] rounded-md border border-cyan-500/20 bg-black/40 px-2 py-2 font-mono text-xs sm:max-w-none sm:px-3 sm:text-sm">
            <option value="featured">Featured</option>
            <option value="price_asc">Price ↑</option>
            <option value="price_desc">Price ↓</option>
            <option value="trust">Trust</option>
            <option value="charity">Charity allocation</option>
          </select>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {SHOP_CATEGORIES.map((item) => (
            <button
              key={item.id}
              onClick={() => setCategory(item.id)}
              className={`whitespace-nowrap rounded-full border px-3 py-1 font-mono text-xs ${category === item.id ? "border-cyan-400 bg-cyan-400/10 text-cyan-200" : "border-white/10 text-zinc-400"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6 space-y-6">
        {catalog.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-48 animate-pulse rounded-2xl bg-white/5" />)}</div>
        ) : catalog.isError ? (
          <div className="rounded-2xl border border-amber-500/30 p-6 text-amber-200">Catalog could not load. Retry shortly.</div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-white/10 p-10 text-center text-zinc-400">No listings match this filter.</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.slice(0, visibleCount).map((product) => (
              <button key={product.sku} onClick={() => setSelected(product)} className="rounded-2xl border border-white/10 bg-[#0b1016] p-3 text-left hover:border-cyan-400/40 sm:p-4">
                <h2 className="mb-2 text-base font-semibold sm:order-none sm:mb-0 sm:text-lg">{product.title}</h2>
                <ShopProductImage src={shopProductImage(product.sku)} alt={product.title} width={320} height={320} className="mb-2 h-24 w-full rounded-xl object-cover sm:mb-3 sm:h-auto sm:aspect-square" />
                <div className="mb-3 flex items-center justify-between font-mono text-[10px] text-cyan-400">
                  <span>{product.sku}</span>
                  <span className="text-emerald-300">{product.glyph}</span>
                </div>
                <Badge className="mb-2 border-white/10 bg-white/5 text-[10px] text-amber-200">{rarityFor(product)}</Badge>
                <p className="mt-2 hidden line-clamp-2 text-sm text-zinc-400 sm:block">{product.description}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0 break-words font-mono text-cyan-300">{formatUsd(product.priceCents)} modeled · {sky444tShopPrice(product.priceCents)} SKY444T</span>
                  <span className="flex items-center gap-1 text-xs text-amber-300"><Star className="h-3 w-3" />catalog {product.trustScore}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {product.pgpVerified && <Badge className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300">Catalog PGP verified</Badge>}
                  <Badge variant="outline" className="border-white/10 text-zinc-400">Escrow preview {product.escrowRating}</Badge>
                  {product.charityCauseId && <Badge className="border-amber-500/30 bg-amber-500/10 text-amber-200">{product.charityAllocationBps / 100}% impact</Badge>}
                  <Badge className="border-rose-500/30 bg-rose-500/10 text-rose-100">{modeledShopImpactLabel(product.charityAllocationBps)}</Badge>
                </div>
              </button>
            ))}
          </div>
        )}
        {products.length > visibleCount ? (
          <Button variant="outline" className="w-full" onClick={() => setVisibleCount((count) => count + 4)}>
            Show more listings
          </Button>
        ) : null}

        <MobileSection title="Shop notes and guest preview">
          <div className="mt-4"><GuestBrowseCta surface="shop" /></div>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
            Lawful privacy hardware, creator editions, and charity supporter bundles. Visual language is terminal-noir; every listing is an ethical product. Live fiat checkout remains Unpublished. Card checkout uses Stripe TEST mode only.
          </p>
          <p className="mt-2 max-w-2xl text-xs leading-5 text-cyan-200/80">
            Transparent take-rate: 5% platform fee + 2% charity allocation + 93% vendor payout. Featured slots and verified PGP vendor badge tiers are listed below. USD figures are catalog preview prices, not a live checkout quote. Trust and escrow scores are catalog preview labels. SKY444T remains a $0-value Sepolia test token with no fiat cash-out.
            In-app utility credit value is $0.44 per SKY444T. Dropship listings add a +44% markup and route paid orders to admin fulfillment.
          </p>
          <p className="mt-2 text-xs"><Link href="/token-store" className="text-cyan-300 underline">Buy SKY444T utility credits</Link></p>
        </MobileSection>
        <MobileSection title="Treasury and round-up">
          <div className="mt-6"><Sky444tTreasuryBanner /></div>
          <div className="mt-4"><RoundUpToggle amount={cart.data?.totalSky444t || 10} /></div>
        </MobileSection>
        {flashDrop && (
          <MobileSection title="Flash drop">
            <button
              type="button"
              onClick={() => setSelected(flashDrop)}
              className="mt-6 w-full rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-left"
            >
              <p className="font-mono text-[10px] tracking-[0.25em] text-amber-200">FLASH DROPS</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="text-lg font-semibold">{flashDrop.title}</span>
                <Badge className="border-amber-400/40 bg-amber-400/10 text-amber-200">{rarityFor(flashDrop)}</Badge>
              </div>
              <p className="mt-1 text-xs text-zinc-400">Rotating highlight · sandbox SKY444T only · no fiat checkout</p>
            </button>
          </MobileSection>
        )}

        <MobileSection title="Vendor badges and featured slots">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#0b1016] p-5">
            <h2 className="font-semibold">Verified PGP vendor badges</h2>
            <p className="mt-1 text-xs text-zinc-500">Catalog preview badges, not a live vendor accreditation.</p>
            {economy.isLoading && <p className="mt-3 text-sm text-zinc-500">Loading catalog vendor badges…</p>}
            {economy.isError && <p className="mt-3 text-sm text-amber-200">Catalog vendor badges could not load.</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {(economy.data?.badgeTiers ?? []).map((tier) => (
                <Badge key={tier.id} className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300">{tier.label}</Badge>
              ))}
            </div>
            <div className="mt-3 space-y-2">
              {(economy.data?.vendors ?? []).slice(0, 6).map((vendor) => (
                <div key={vendor.vendorFingerprint} className="flex items-center justify-between text-xs text-zinc-400">
                  <span>{vendor.vendorName}</span>
                  <span className="font-mono text-emerald-300">{vendor.badgeTier}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0b1016] p-5">
            <h2 className="font-semibold">Featured / promoted slots</h2>
            <p className="mt-1 text-xs text-zinc-500">{economy.data?.takeRate.label ?? "Catalog preview slots. Featured placement is not a live paid promotion."}</p>
            {economy.isLoading && <p className="mt-3 text-sm text-zinc-500">Loading catalog slots…</p>}
            {economy.isError && <p className="mt-3 text-sm text-amber-200">Catalog slots could not load.</p>}
            <div className="mt-3 space-y-2">
              {(economy.data?.featuredSlots ?? []).map((slot: any) => (
                <div key={slot.slotId} className="rounded-xl border border-white/10 p-3 text-xs">
                  <div className="font-medium text-zinc-100">{slot.label}</div>
                  <div className="text-zinc-500">{slot.status} · {slot.monthlySky444t} SKY444T</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        </MobileSection>

        <MobileSection title="Flash drops and group buys">
        <Suspense fallback={null}>
          <FlashDropsGroupBuyPanel />
        </Suspense>
        </MobileSection>

        {isAuthenticated && user?.id ? (
          <MobileSection title="Wishlist and shipping">
          <div className="space-y-3">
            <Suspense fallback={null}>
              <WishlistPanel userId={user.id} canEdit />
            </Suspense>
            <div className="rounded-2xl border border-white/10 bg-[#0b1016] p-4" data-testid="wishlist-shipping-form">
              <h2 className="font-semibold">Private gift shipping</h2>
              <p className="mt-1 text-xs text-zinc-500">Saved only for /admin fulfillment. Spoil-from-Shop buyers never see this address.</p>
              <div className="mt-3 grid gap-2 md:grid-cols-2">
                <Input placeholder="Name" value={shipping.shippingName} onChange={(e) => setShipping({ ...shipping, shippingName: e.target.value })} />
                <Input placeholder="Address" value={shipping.shippingLine1} onChange={(e) => setShipping({ ...shipping, shippingLine1: e.target.value })} />
                <Input placeholder="City" value={shipping.shippingCity} onChange={(e) => setShipping({ ...shipping, shippingCity: e.target.value })} />
                <Input placeholder="Region" value={shipping.shippingRegion} onChange={(e) => setShipping({ ...shipping, shippingRegion: e.target.value })} />
                <Input placeholder="Postal" value={shipping.shippingPostal} onChange={(e) => setShipping({ ...shipping, shippingPostal: e.target.value })} />
                <Input placeholder="Country" value={shipping.shippingCountry} onChange={(e) => setShipping({ ...shipping, shippingCountry: e.target.value })} />
              </div>
              <Button className="mt-3" size="sm" onClick={() => saveShipping.mutate(shipping)}>Save private address</Button>
            </div>
          </div>
          </MobileSection>
        ) : null}

        <ShopStorefront />

        <OriginalsCatalog compact />

        <BundleCatalog />

        <MobileSection title="Dropship catalog">
        <Suspense fallback={null}>
          <DropshipCatalog />
        </Suspense>
        </MobileSection>

        <MobileSection title="Sandbox cart">
        <div className="rounded-2xl border border-white/10 bg-[#0b1016] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold"><ShoppingCart className="h-4 w-4 text-cyan-300" /> Sandbox cart ({cartCount})</h2>
            {!sandbox && <span className="flex items-center gap-1 font-mono text-xs text-amber-300"><Lock className="h-3 w-3" /> Checkout fail-closed</span>}
          </div>
          {!isAuthenticated ? (
            <p className="text-sm text-zinc-400">Sign in with PGP to use the sandbox cart. <Link href="/login" className="text-cyan-300 underline">Open login</Link></p>
          ) : (
            <div className="space-y-3">
              {(cart.data?.items ?? []).length === 0 ? <p className="text-sm text-zinc-500">Cart is empty.</p> : cart.data?.items.map((item: any) => (
                <div key={item.sku} className="flex justify-between font-mono text-sm">
                  <span>{item.product.title} × {item.quantity}</span>
                  <span>{item.lineSky444t} SKY444T</span>
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => grant.mutate()} disabled={!sandbox || grant.isPending}>Claim 50 SKY444T starter</Button>
                <Button onClick={() => checkout.mutate()} disabled={!sandbox || checkout.isPending || cartCount === 0}>
                  {sandbox ? "Sandbox checkout" : "Checkout disabled"}
                </Button>
              </div>
              <p className="text-xs text-zinc-500">SKY444T redemption is sandbox-only and uses $0-value Sepolia test tokens. Production checkout stays fail-closed.</p>
              {(memeOptions.data?.doge || memeOptions.data?.trump) && (
                <div className="flex flex-wrap gap-2">
                  {memeOptions.data?.doge ? (
                    <Button variant="outline" disabled={!isAuthenticated || cartCount === 0 || memeCheckout.isPending} onClick={() => memeCheckout.mutate({
                      coin: "doge",
                      usdCents: Math.max(1, (cart.data?.items ?? []).reduce((sum: number, item: any) => sum + (item.product?.priceCents ?? 0) * item.quantity, 0)),
                      cart: (cart.data?.items ?? []).map((item: any) => ({ sku: item.sku, quantity: item.quantity, title: item.product?.title })),
                    })}>Pay with DOGE</Button>
                  ) : null}
                  {memeOptions.data?.trump ? (
                    <Button variant="outline" disabled={!isAuthenticated || cartCount === 0 || memeCheckout.isPending} onClick={() => memeCheckout.mutate({
                      coin: "trump",
                      usdCents: Math.max(1, (cart.data?.items ?? []).reduce((sum: number, item: any) => sum + (item.product?.priceCents ?? 0) * item.quantity, 0)),
                      cart: (cart.data?.items ?? []).map((item: any) => ({ sku: item.sku, quantity: item.quantity, title: item.product?.title })),
                    })}>Pay with TRUMP</Button>
                  ) : null}
                </div>
              )}
              {memePayId ? <MemePaymentPanel publicId={memePayId} /> : null}
              <MemeCoinDisclaimer compact />
              {checkoutNote && <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm text-emerald-200">{checkoutNote}</p>}
            </div>
          )}
        </div>
        </MobileSection>
      </div>

      <ShopCartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />

      {selected && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center bg-black/80 p-4" onClick={() => setSelected(null)}>
          <div className="w-full max-w-lg rounded-2xl border border-cyan-500/20 bg-[#0b1016] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center gap-2 font-mono text-xs text-cyan-400"><Shield className="h-3 w-3" /> {selected.vendorName}</div>
            <h3 className="text-2xl font-bold">{selected.title}</h3>
            <p className="mt-2 text-sm text-zinc-400">{selected.description}</p>
            <p className="mt-3 font-mono text-[11px] text-emerald-300">PGP {selected.vendorFingerprint}</p>
            <p className="mt-2 font-mono text-cyan-300">{formatUsd(selected.priceCents)} modeled · {sky444tShopPrice(selected.priceCents)} SKY444T · catalog trust {selected.trustScore}</p>
            {selected.charityCauseId && <p className="mt-2 text-xs text-amber-200">Charity impact allocation: {selected.charityAllocationBps / 100}% to {selected.charityCauseId} (sandbox points, not a live disbursement).</p>}
            <p className="mt-2 text-xs text-rose-100">{modeledShopImpactLabel(selected.charityAllocationBps)}. Shop orders route a set percent to the community pot as Impact Points.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={() => {
                shopCart.addItem({ sku: selected.sku, quantity: 1 });
                toast.success("Added to persistent cart");
              }}>Add to cart</Button>
              <Link href={`/shop/product/${selected.sku}`}><Button variant="outline">View product</Button></Link>
              <Button disabled={!sandbox || addToCart.isPending} onClick={() => {
                if (!isAuthenticated) { window.location.href = "/login"; return; }
                addToCart.mutate({ sku: selected.sku, quantity: 1 });
              }}>{sandbox ? "Sandbox cart" : "Cart fail-closed"}</Button>
              <Button variant="outline" data-testid="add-to-wishlist" onClick={() => {
                if (!isAuthenticated) { window.location.href = "/login"; return; }
                addWishlist.mutate({ sku: selected.sku });
              }}>Add to wishlist</Button>
              <Button variant="outline" onClick={() => setSelected(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
