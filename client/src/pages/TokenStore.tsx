import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Sky444tTreasuryBanner } from "@/components/Sky444tTreasuryBanner";
import { TOKEN_STORE_DISCLOSURE, UTILITY_SPEND_TABLE } from "@shared/token-store";
import { SKY444T_SUPPLY_SPLIT, SKY444T_TOKEN } from "@shared/sky444t-treasury";

export default function TokenStore() {
  const { isAuthenticated } = useAuth();
  const store = trpc.dropship.tokenStore.useQuery();
  const [customQty, setCustomQty] = useState("25");
  const [cryptoToken, setCryptoToken] = useState<"ETH" | "DOGE" | "TRUMP" | "USDC">("USDC");
  const [txHash, setTxHash] = useState("");
  const buy = trpc.dropship.buyCredits.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(result.message);
        if ("url" in result && result.url) window.location.href = result.url;
        store.refetch();
      }
    },
  });
  const topUpAi = trpc.dropship.topUpAi.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("HOPE AI credits topped up from SKY444T.");
    },
  });

  const quantity = Number(customQty);
  const customUsd = Number.isInteger(quantity) && quantity > 0 ? (quantity * 0.44).toFixed(2) : "0.00";

  return (
    <div className="min-h-screen bg-[#05070a] text-zinc-100">
      <div className="border-b border-cyan-500/10 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.12),transparent_55%)]">
        <div className="container mx-auto space-y-4 px-4 py-10">
          <p className="font-mono text-[11px] tracking-[0.3em] text-cyan-400">SKY444T UTILITY CREDIT STORE</p>
          <h1 className="text-4xl font-black tracking-tight">Treasury top-up · $0.44 per credit</h1>
          <p className="max-w-3xl text-sm text-amber-200">{TOKEN_STORE_DISCLOSURE}</p>
          <Sky444tTreasuryBanner />
        </div>
      </div>

      <div className="container mx-auto space-y-8 px-4 py-8">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 p-4"><div className="text-xs text-zinc-500">Total supply</div><div className="font-mono text-2xl">{SKY444T_SUPPLY_SPLIT.totalSupply.toLocaleString()}</div></div>
          <div className="rounded-2xl border border-white/10 p-4"><div className="text-xs text-zinc-500">Community rewards pool</div><div className="font-mono text-2xl text-emerald-300">{(store.data?.treasury.communityRewardsRemaining ?? SKY444T_SUPPLY_SPLIT.communityRewardsPool).toLocaleString()} left</div></div>
          <div className="rounded-2xl border border-white/10 p-4"><div className="text-xs text-zinc-500">Token-store pool</div><div className="font-mono text-2xl text-cyan-300">{(store.data?.treasury.tokenStoreRemaining ?? SKY444T_SUPPLY_SPLIT.tokenStorePool).toLocaleString()} left</div></div>
        </div>
        <p className="font-mono text-xs text-zinc-400">Contract {SKY444T_TOKEN.contractAddress} · receiving wallet {store.data?.receivingWallet}</p>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {(store.data?.bundles ?? []).map((bundle) => (
            <div key={bundle.id} className="rounded-2xl border border-cyan-500/20 bg-[#0b1016] p-4">
              <h2 className="text-lg font-semibold">{bundle.label}</h2>
              <p className="mt-2 font-mono text-cyan-300">{bundle.sky444t.toLocaleString()} SKY444T · ${(bundle.priceCents / 100).toFixed(2)}</p>
              <p className="mt-2 text-xs text-zinc-400">{bundle.blurb}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" disabled={!isAuthenticated || buy.isPending} onClick={() => buy.mutate({ bundleId: bundle.id, paymentMethod: "stripe" })}>Stripe</Button>
                <Button size="sm" variant="outline" disabled={!isAuthenticated || buy.isPending} onClick={() => buy.mutate({ bundleId: bundle.id, paymentMethod: "crypto", cryptoToken, cryptoTxHash: txHash })}>Crypto tx</Button>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0b1016] p-5">
          <h2 className="font-semibold">Custom quantity at $0.44 / coin</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Input value={customQty} onChange={(e) => setCustomQty(e.target.value)} className="max-w-[140px] font-mono" />
            <span className="self-center font-mono text-cyan-300">${customUsd}</span>
            <Button disabled={!isAuthenticated || buy.isPending} onClick={() => buy.mutate({ quantity, paymentMethod: "stripe" })}>Buy custom with Stripe</Button>
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            <select value={cryptoToken} onChange={(e) => setCryptoToken(e.target.value as typeof cryptoToken)} className="rounded-md border border-white/10 bg-black/40 px-3 py-2 text-sm">
              <option value="USDC">USDC</option>
              <option value="ETH">ETH</option>
              <option value="DOGE">DOGE</option>
              <option value="TRUMP">TRUMP</option>
            </select>
            <Input value={txHash} onChange={(e) => setTxHash(e.target.value)} placeholder="0x transaction hash" className="font-mono" />
          </div>
          <p className="mt-2 text-xs text-zinc-500">Crypto payments queue for /admin verification before credits are issued. This is not an IPO or ICO.</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0b1016] p-5">
          <h2 className="font-semibold">What 1 SKY444T Buys Inside Skycoin4444</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-zinc-500"><tr><th className="py-2">Sink</th><th>Utility</th></tr></thead>
              <tbody>
                {UTILITY_SPEND_TABLE.map((row) => (
                  <tr key={row.sink} className="border-t border-white/10">
                    <td className="py-2"><Link href={row.route} className="text-cyan-300 underline">{row.sink}</Link></td>
                    <td className="py-2 text-zinc-400">{row.example}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 p-5">
          <h2 className="font-semibold">HOPE AI credit packs</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {(store.data?.aiPacks ?? []).map((pack) => (
              <Button key={pack.id} variant="outline" disabled={!isAuthenticated || topUpAi.isPending} onClick={() => topUpAi.mutate({ packId: pack.id })}>
                {pack.label} · {pack.sky444tCost} SKY444T
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
