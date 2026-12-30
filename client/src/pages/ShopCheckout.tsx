import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { formatUsd } from "@shared/super-shop-catalog";
import { useShopCart } from "@/hooks/useShopCart";
import { SHOP_GUEST_ORDER_TOKENS_KEY } from "@shared/shop-checkout";
import { MemePaymentPanel } from "@/components/MemePaymentPanel";
import { MemeCoinDisclaimer } from "@/components/MemeCoinDisclaimer";
import { ShopProductImage } from "@/components/ShopProductImage";

const METHOD_COPY = {
  stripe: { label: "Stripe TEST", detail: "Card checkout in Stripe test mode. Live keys are blocked." },
  sky444t: { label: "SKY444T", detail: "Spend $0-value Sepolia utility credits at $0.44 each. Not an investment." },
  crypto: { label: "Crypto", detail: "ETH, DOGE, TRUMP, or USDC. Admin verifies the tx hash." },
} as const;

export default function ShopCheckout() {
  const { user, isAuthenticated } = useAuth();
  const { lines, setQuantity } = useShopCart();
  const config = trpc.shopCheckout.config.useQuery();
  const [email, setEmail] = useState(() => user?.email || (typeof window !== "undefined" ? localStorage.getItem("sky4444.shop.checkout.email") || "" : ""));
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "sky444t" | "crypto">("stripe");
  const [cryptoToken, setCryptoToken] = useState<"ETH" | "DOGE" | "TRUMP" | "USDC">("USDC");
  const [txHash, setTxHash] = useState("");
  const [memePayId, setMemePayId] = useState<string | null>(null);
  const memeOptions = trpc.memeCoins.paymentOptions.useQuery();
  const [shipping, setShipping] = useState(() => {
    const fallback = { name: user?.name ?? "", line1: "", city: "", region: "", postal: "", country: "US" };
    if (typeof window === "undefined") return fallback;
    try {
      return { ...fallback, ...JSON.parse(localStorage.getItem("sky4444.shop.checkout.shipping") || "{}") };
    } catch {
      return fallback;
    }
  });
  const quote = trpc.shopCheckout.quote.useQuery({ lines, country: shipping.country, region: shipping.region }, { enabled: lines.length > 0 });
  useEffect(() => {
    localStorage.setItem("sky4444.shop.checkout.email", email);
    localStorage.setItem("sky4444.shop.checkout.shipping", JSON.stringify(shipping));
  }, [email, shipping]);
  const checkout = trpc.shopCheckout.checkout.useMutation({
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      if (result.guestAccessToken) {
        const stored = JSON.parse(localStorage.getItem(SHOP_GUEST_ORDER_TOKENS_KEY) || "{}");
        stored[String(result.orderId)] = result.guestAccessToken;
        localStorage.setItem(SHOP_GUEST_ORDER_TOKENS_KEY, JSON.stringify(stored));
      }
      if ("url" in result && result.url) {
        window.location.href = result.url;
        return;
      }
      if ("memePayment" in result && result.memePayment?.publicId) {
        setMemePayId(result.memePayment.publicId);
        toast.success(result.message);
        return;
      }
      toast.success(result.message);
      window.location.href = `/orders/${result.orderId}${result.guestAccessToken ? `?token=${result.guestAccessToken}` : ""}`;
    },
  });

  const totals = quote.data?.totals;
  const canPay = lines.length > 0
    && Boolean(totals)
    && !config.isLoading
    && !config.isError
    && !quote.isPending
    && !quote.isError
    && email.includes("@")
    && shipping.line1
    && shipping.city
    && shipping.postal;

  const summary = useMemo(() => quote.data?.lines ?? [], [quote.data]);

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-zinc-100">
      <div className="container mx-auto grid max-w-5xl gap-6 px-4 py-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <p className="font-mono text-[11px] tracking-[0.3em] text-cyan-400">SUPER SHOP CHECKOUT</p>
          <h1 className="text-3xl font-black">One-page checkout</h1>
          <p className="text-sm text-zinc-400">Guest checkout needs only an email. Signed-in carts stay saved. Stripe stays in TEST mode.</p>
          {config.isLoading && <p role="status" className="text-sm text-zinc-500">Loading payment configuration…</p>}
          {config.isError && (
            <p role="alert" className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">
              Payment configuration could not load. Payment stays disabled.
              <button type="button" className="ml-2 underline" onClick={() => config.refetch()}>Retry</button>
            </p>
          )}
          {config.data?.stripeMode === "blocked-live" && <p className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">Live Stripe keys are blocked on this shop.</p>}
          <section className="rounded-2xl border border-white/10 bg-[#0b1016] p-4">
            <h2 className="font-semibold">Contact</h2>
            <Input className="mt-3" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email for confirmation" />
            {!isAuthenticated && <p className="mt-2 text-xs text-zinc-500">No account required. <Link href="/login" className="text-cyan-300 underline">Sign in</Link> to keep order history.</p>}
          </section>
          <section className="rounded-2xl border border-white/10 bg-[#0b1016] p-4">
            <h2 className="font-semibold">Shipping</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {([
                ["name", "Full name"],
                ["line1", "Address"],
                ["city", "City"],
                ["region", "State / region"],
                ["postal", "Postal code"],
                ["country", "Country"],
              ] as const).map(([field, label]) => (
                <Input key={field} value={shipping[field]} onChange={(e) => setShipping({ ...shipping, [field]: e.target.value })} placeholder={label} />
              ))}
            </div>
          </section>
          <section className="rounded-2xl border border-white/10 bg-[#0b1016] p-4">
            <h2 className="font-semibold">Payment</h2>
            <div className="mt-3 grid gap-2">
              {(["stripe", "sky444t", "crypto"] as const).map((method) => (
                <button key={method} type="button" onClick={() => setPaymentMethod(method)} className={`rounded-xl border px-3 py-2 text-left ${paymentMethod === method ? "border-cyan-400 bg-cyan-400/10" : "border-white/10"}`}>
                  <div className="text-sm font-medium">{METHOD_COPY[method].label}</div>
                  <div className="text-xs text-zinc-400">{METHOD_COPY[method].detail}</div>
                </button>
              ))}
            </div>
            {paymentMethod === "crypto" && (
              <div className="mt-3 space-y-2">
                <select value={cryptoToken} onChange={(e) => setCryptoToken(e.target.value as typeof cryptoToken)} className="w-full rounded-md border border-white/10 bg-black/40 px-3 py-2">
                  <option value="USDC">USDC</option>
                  <option value="ETH">ETH</option>
                  {memeOptions.data?.doge ? <option value="DOGE">DOGE</option> : null}
                  {memeOptions.data?.trump ? <option value="TRUMP">TRUMP</option> : null}
                </select>
                {cryptoToken === "DOGE" || cryptoToken === "TRUMP" ? (
                  <p className="text-xs text-zinc-400">A 15-minute locked quote, receive address, and QR appear after you place the order.</p>
                ) : (
                  <Input value={txHash} onChange={(e) => setTxHash(e.target.value)} placeholder="0x transaction hash" className="font-mono" />
                )}
                {memePayId ? <MemePaymentPanel publicId={memePayId} /> : null}
                <MemeCoinDisclaimer compact />
              </div>
            )}
          </section>
        </div>
        <aside className="h-fit rounded-2xl border border-cyan-500/20 bg-[#0b1016] p-4 lg:sticky lg:top-4">
          <h2 className="font-semibold">Order summary</h2>
          {lines.length === 0 ? <p className="mt-3 text-sm text-zinc-500">Cart is empty. <Link href="/shop" className="text-cyan-300 underline">Browse the shop</Link></p> : (
            <div className="mt-3 space-y-3">
              {quote.isPending && <p role="status" className="text-xs text-zinc-500">Loading verified cart totals…</p>}
              {quote.isError && (
                <div role="alert" className="rounded-xl border border-amber-400/30 p-3 text-xs text-amber-200">
                  Totals could not load. Payment stays disabled.
                  <button type="button" className="ml-2 underline" onClick={() => quote.refetch()}>Retry</button>
                </div>
              )}
              {summary.map((line) => (
                <div key={`${line.sku}-${line.variant ?? ""}`} className="flex items-center gap-3">
                  <ShopProductImage src={line.image} alt="" width={48} height={48} className="h-12 w-12 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm">{line.title}</div>
                    <div className="font-mono text-[11px] text-zinc-500">{line.variant || "Standard"} · {formatUsd(line.retailPriceCents)}</div>
                  </div>
                  <Input className="w-16" type="number" min={0} max={10} value={line.quantity} onChange={(e) => setQuantity(line.sku, line.variant, Number(e.target.value))} />
                </div>
              ))}
              <div className="space-y-1 border-t border-white/10 pt-3 font-mono text-sm">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatUsd(totals?.subtotalCents ?? 0)}</span></div>
                <div className="flex justify-between"><span>{totals?.shippingLabel ?? "Shipping"}</span><span>{formatUsd(totals?.shippingCents ?? 0)}</span></div>
                <div className="flex justify-between"><span>{totals?.taxLabel ?? "Tax estimate"}</span><span>{formatUsd(totals?.taxCents ?? 0)}</span></div>
                <div className="flex justify-between text-cyan-300"><span>Total</span><span>{formatUsd(totals?.totalCents ?? 0)}</span></div>
                <div className="text-xs text-zinc-500">{totals?.sky444tAmount ?? 0} SKY444T utility equivalent</div>
              </div>
              {!canPay && <p className="text-xs text-amber-200">Enter email, address, city, and postal code to enable payment.</p>}
              <Button className="w-full" disabled={!canPay || checkout.isPending || Boolean(memePayId)} onClick={() => checkout.mutate({
                email,
                lines,
                shipping: { ...shipping, name: shipping.name || user?.name || "Buyer" },
                paymentMethod,
                cryptoToken,
                cryptoTxHash: txHash || undefined,
              })}>
                {checkout.isPending ? "Placing order…" : `Pay ${formatUsd(totals?.totalCents ?? 0)}`}
              </Button>
              <p className="text-[11px] leading-5 text-zinc-500">Tax and shipping are estimates. Paid orders route to /admin fulfillment. <Link href="/shop/returns" className="text-cyan-300 underline">Returns policy</Link></p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
