import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { formatUsd } from "@shared/super-shop-catalog";

export function OriginalsCatalog({ compact = false }: { compact?: boolean }) {
  const catalog = trpc.sprint101.originals.useQuery();
  const items = catalog.data ?? [];
  return (
    <section className="space-y-4 overflow-x-hidden rounded-2xl border border-emerald-500/20 bg-[#0b1016] p-4 sm:p-5" data-testid="originals-catalog">
      <div>
        <p className="font-mono text-[11px] tracking-[0.3em] text-emerald-300">SKYCOIN ORIGINALS</p>
        <h2 className="mt-1 text-2xl font-bold">Useful digital packs, delivered after Stripe TEST checkout</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400">
          Instant downloads after payment. Signed links expire. Charity percentages are modeled impact hooks, not a live disbursement.
        </p>
      </div>
      {catalog.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">{[0, 1].map((i) => <div key={i} className="h-48 animate-pulse rounded-2xl bg-white/5" />)}</div>
      ) : (
        <div className={`grid gap-4 ${compact ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
          {items.map((item) => (
            <Link key={item.sku} href={`/shop/originals/${item.sku}`} className="rounded-2xl border border-white/10 bg-black/30 p-3 hover:border-emerald-400/40">
              <img src={item.coverPath} alt="" className="mb-3 h-36 w-full rounded-xl object-cover" loading="lazy" />
              <div className="font-mono text-[10px] text-emerald-300">{item.sku}</div>
              <h3 className="mt-1 font-semibold">{item.title}</h3>
              <p className="mt-2 line-clamp-3 text-xs text-zinc-400">{item.description}</p>
              <p className="mt-3 font-mono text-sm text-cyan-300">{formatUsd(item.priceCents)}</p>
              {item.charityAllocationBps > 0 && (
                <p className="mt-1 text-[11px] text-amber-200">{item.charityAllocationBps / 100}% modeled charity hook · {item.charityCauseId}</p>
              )}
            </Link>
          ))}
        </div>
      )}
      <Link href="/shop/originals" className="inline-block text-sm text-emerald-300 underline">Open the Originals catalog</Link>
    </section>
  );
}

export function BundleCatalog() {
  const { isAuthenticated } = useAuth();
  const bundles = trpc.sprint101.bundles.useQuery();
  const checkout = trpc.sprint101.checkoutBundle.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else if (result.url) window.location.href = result.url;
    },
  });
  return (
    <section className="space-y-4 overflow-x-hidden rounded-2xl border border-amber-500/20 bg-[#0b1016] p-4 sm:p-5" data-testid="bundle-catalog">
      <div>
        <p className="font-mono text-[11px] tracking-[0.3em] text-amber-200">PHYSICAL PACKAGES</p>
        <h2 className="mt-1 text-2xl font-bold">Curated DHgate bundles</h2>
        <p className="mt-2 text-sm text-zinc-400">Unbranded catalog items with a bundle discount and a combined shipping estimate. Paid orders still route to /admin.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {(bundles.data ?? []).map((bundle) => (
          <article key={bundle.id} className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <h3 className="font-semibold">{bundle.title}</h3>
            <p className="mt-2 text-xs text-zinc-400">{bundle.description}</p>
            <ul className="mt-3 space-y-1 text-xs text-zinc-300">
              {bundle.quote.items.map((item) => (
                <li key={item.sku}>{item.title} · {formatUsd(item.retailPriceCents)}</li>
              ))}
            </ul>
            <p className="mt-3 font-mono text-sm text-cyan-300">
              {formatUsd(bundle.quote.bundlePriceCents)} after {bundle.quote.discountBps / 100}% off · ship est. {formatUsd(bundle.quote.shippingEstimateCents)}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">{bundle.shippingNote}</p>
            <Button
              className="mt-3"
              size="sm"
              disabled={checkout.isPending}
              onClick={() => {
                if (!isAuthenticated) {
                  window.location.href = "/login";
                  return;
                }
                checkout.mutate({ bundleId: bundle.id });
              }}
            >
              Checkout bundle · Stripe TEST
            </Button>
          </article>
        ))}
      </div>
    </section>
  );
}
