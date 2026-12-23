import { useMemo, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Sky444tTreasuryBanner } from "@/components/Sky444tTreasuryBanner";
import { DEFAULT_SIMULATOR_INPUT, projectUnitEconomics, type UnitEconomicsInput } from "@shared/economy-model";
import { SKY444T_SUPPLY_SPLIT, SKY444T_TOKEN } from "@shared/sky444t-treasury";
import { UTILITY_SPEND_TABLE } from "@shared/token-store";
import { UnifiedProfitCard } from "@/components/UnifiedProfitCard";
import { BarChart3, Heart, Store, GraduationCap, Radio, Recycle } from "lucide-react";

function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <div className="flex justify-between text-xs text-white/60">
        <span>{label}</span>
        <span className="font-mono text-[#00ff9d]">{value.toLocaleString()}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[#00ff9d]" />
    </label>
  );
}

function TipAndRaffleMarginCard() {
  const tips = trpc.universalTips.margin.useQuery();
  const raffles = trpc.datingHub.raffles.useQuery();
  return (
    <div className="cyber-card p-5" data-testid="tip-margin-card">
      <h2 className="text-lg font-semibold">Universal tips and Charity Date Raffles</h2>
      <p className="mt-1 text-xs text-zinc-500">{tips.data?.splitLabel ?? "85% recipient / 10% platform / 5% charity"} · raffle tickets default 500 SKY444T with 50/40/10.</p>
      <p className="mt-2 font-mono text-xs text-[#00ff9d]">Tips gross {tips.data?.gross ?? 0} · recipient {tips.data?.recipient ?? 0} · platform {tips.data?.platform ?? 0} · charity {tips.data?.charity ?? 0}</p>
      <p className="mt-1 font-mono text-xs text-[#f59e0b]">Open raffles {(raffles.data ?? []).filter((item) => item.status === "open").length} · drawn {(raffles.data ?? []).filter((item) => item.status === "drawn").length}</p>
    </div>
  );
}

export default function Economy() {
  const { isAuthenticated } = useAuth();
  const [sim, setSim] = useState<UnitEconomicsInput>(DEFAULT_SIMULATOR_INPUT);
  const dashboard = trpc.economyProfitability.dashboard.useQuery(sim);
  const school = trpc.economyProfitability.schoolPricing.useQuery();
  const checkoutSchool = trpc.economyProfitability.checkoutSchool.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(result.message);
      school.refetch();
      dashboard.refetch();
    },
  });
  const spendSink = trpc.economyProfitability.spendSink.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(`Sink recorded: ${result.sink.label}`);
      dashboard.refetch();
    },
  });
  const creatorOffer = trpc.economyProfitability.creatorOffer.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("Creator sandbox offer recorded on the earnings ledger.");
      dashboard.refetch();
    },
  });

  const modeled = useMemo(() => projectUnitEconomics(sim), [sim]);
  const ledger = dashboard.data?.ledger;
  const treasury = dashboard.data?.treasury;
  const sandbox = dashboard.data?.financialSandboxEnabled ?? false;

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-zinc-100">
      <div className="border-b border-[#00ff9d]/15">
        <div className="container mx-auto space-y-4 px-4 py-8 sm:py-10">
          <p className="font-mono text-[11px] tracking-[0.3em] text-[#00ff9d]">SANDBOX ECONOMY</p>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">Profitability and unit-economics dashboard</h1>
          <p className="max-w-3xl text-sm leading-6 text-zinc-400">
            Transparent take-rates, charity splits, modeled creator allocations, and SKY444T sink velocity. Ledger totals come from recorded sandbox events.
            Simulator figures are modeled projections, not live cash or production revenue. {SKY444T_TOKEN.disclaimer}
          </p>
          <Sky444tTreasuryBanner />
          <p className="text-xs text-cyan-200/80">Supply split: {SKY444T_SUPPLY_SPLIT.communityRewardsPool.toLocaleString()} community rewards · {SKY444T_SUPPLY_SPLIT.tokenStorePool.toLocaleString()} token-store credits at $0.44 each.</p>
        </div>
      </div>

      <div className="container mx-auto space-y-8 px-4 py-8">
        <UnifiedProfitCard />
        <TipAndRaffleMarginCard />

        <div className="cyber-card p-5">
          <h2 className="text-lg font-semibold">What 1 SKY444T Buys Inside Skycoin4444</h2>
          <p className="mt-1 text-xs text-zinc-500">In-app utility credit value is $0.44. This is not an investment contract, IPO, or public ICO.</p>
          <div className="mt-3 space-y-2">
            {UTILITY_SPEND_TABLE.map((row) => (
              <div key={row.sink} className="border border-white/10 p-3 text-sm">
                <Link href={row.route} className="text-[#00ff9d] underline">{row.sink}</Link>
                <p className="text-xs text-zinc-400">{row.example}</p>
              </div>
            ))}
          </div>
        </div>

        {dashboard.isLoading && (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true" aria-live="polite">
            {[0, 1, 2, 3].map((i) => <div key={i} className="cyber-card h-28 animate-pulse" />)}
          </div>
        )}
        {dashboard.isError && (
          <div className="cyber-card p-5 text-sm text-[#f59e0b]">
            Economy ledger could not load. Public modeled figures stay unpublished until the query succeeds.
            <button type="button" className="ml-3 underline" onClick={() => dashboard.refetch()}>Retry</button>
          </div>
        )}
        {!dashboard.isLoading && !dashboard.isError && (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Sandbox Gross Merchandise Value", value: ledger?.grossMerchandiseValue ?? 0, icon: Store },
              { label: "Sandbox Net Platform Revenue", value: ledger?.netPlatformRevenue ?? 0, icon: BarChart3 },
              { label: "Charity Impact Generated", value: ledger?.charityImpactGenerated ?? 0, icon: Heart },
              { label: "Creator / vendor allocations", value: ledger?.creatorOrVendorPayouts ?? 0, icon: Radio },
            ].map((card) => (
              <div key={card.label} className="cyber-card p-4">
                <card.icon className="mb-2 h-4 w-4 text-[#00ff9d]" />
                <div className="text-xs text-zinc-500">{card.label}</div>
                <div className="mt-1 font-mono text-2xl text-[#00ff9d]">{card.value.toLocaleString()} SKY444T</div>
                <div className="text-[11px] text-[#f59e0b]/80">$0-value test tokens · ledger total</div>
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="cyber-card p-5">
            <h2 className="text-lg font-semibold">Profitability simulator</h2>
            <p className="mt-1 text-xs text-zinc-500">Adjust take-rate, traffic, conversion, and charity split. Outputs stay labeled as modeled SKY444T units, not cash.</p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <SliderField label="Monthly visitors" value={sim.monthlyVisitors} min={500} max={50000} step={100} onChange={(monthlyVisitors) => setSim({ ...sim, monthlyVisitors })} />
              <SliderField label="Conversion (bps)" value={sim.conversionRateBps} min={50} max={1200} step={10} onChange={(conversionRateBps) => setSim({ ...sim, conversionRateBps })} />
              <SliderField label="Average order (SKY444T)" value={sim.averageOrderSky444t} min={20} max={800} step={10} onChange={(averageOrderSky444t) => setSim({ ...sim, averageOrderSky444t })} />
              <SliderField label="Marketplace platform take (bps)" value={sim.marketplacePlatformBps} min={100} max={1200} step={25} onChange={(marketplacePlatformBps) => setSim({ ...sim, marketplacePlatformBps })} />
              <SliderField label="Marketplace charity split (bps)" value={sim.marketplaceCharityBps} min={0} max={800} step={25} onChange={(marketplaceCharityBps) => setSim({ ...sim, marketplaceCharityBps })} />
              <SliderField label="Creator gross (SKY444T)" value={sim.creatorGrossSky444t} min={0} max={40000} step={100} onChange={(creatorGrossSky444t) => setSim({ ...sim, creatorGrossSky444t })} />
              <SliderField label="School Pro subscribers" value={sim.schoolProSubscribers} min={0} max={400} step={1} onChange={(schoolProSubscribers) => setSim({ ...sim, schoolProSubscribers })} />
              <SliderField label="Monthly opex (SKY444T units)" value={sim.monthlyOpexSky444t} min={500} max={20000} step={100} onChange={(monthlyOpexSky444t) => setSim({ ...sim, monthlyOpexSky444t })} />
            </div>
          </div>
          <div className="cyber-card p-5">
            <h2 className="text-lg font-semibold">Modeled monthly projection</h2>
            <dl className="mt-4 space-y-2 font-mono text-sm">
              <div className="flex justify-between"><dt>Modeled GMV</dt><dd>{modeled.gmv.toLocaleString()}</dd></div>
              <div className="flex justify-between"><dt>Net platform revenue</dt><dd>{modeled.netPlatformRevenue.toLocaleString()}</dd></div>
              <div className="flex justify-between"><dt>Charity impact</dt><dd>{modeled.charityImpact.toLocaleString()}</dd></div>
              <div className="flex justify-between"><dt>Modeled creator allocations</dt><dd>{modeled.creatorPayouts.toLocaleString()}</dd></div>
              <div className="flex justify-between"><dt>Modeled vendor allocations</dt><dd>{modeled.vendorPayouts.toLocaleString()}</dd></div>
              <div className="flex justify-between"><dt>Monthly margin</dt><dd className={modeled.profitable ? "text-[#00ff9d]" : "text-[#f59e0b]"}>{modeled.monthlyMargin.toLocaleString()}</dd></div>
              <div className="flex justify-between"><dt>Break-even GMV</dt><dd>{modeled.breakEvenGmv?.toLocaleString() ?? "n/a"}</dd></div>
            </dl>
            <p className="mt-4 text-xs text-[#f59e0b]/80">{modeled.disclaimer}</p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="cyber-card p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Store className="h-4 w-4 text-[#00ff9d]" /> Marketplace take-rate</h2>
            <p className="mt-2 text-sm text-zinc-400">{dashboard.data?.marketplace.takeRate.label ?? "5% platform + 2% charity + 93% vendor"}</p>
            <div className="mt-3 space-y-2">
              {(dashboard.data?.marketplace.featuredSlots ?? []).map((slot: any) => (
                <div key={slot.slotId} className="border border-[#00ff9d]/15 p-3 text-xs">
                  <div className="font-medium">{slot.label}</div>
                  <div className="text-zinc-500">{slot.status} · {slot.monthlySky444t} SKY444T</div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(dashboard.data?.marketplace.badgeTiers ?? []).map((tier: any) => (
                <span key={tier.id} className="border border-[#00ff9d]/30 px-2 py-1 text-[11px] text-[#00ff9d]">{tier.label}</span>
              ))}
            </div>
          </div>
          <div className="cyber-card p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Radio className="h-4 w-4 text-[#00ff9d]" /> Creator earnings ledger</h2>
            <p className="mt-2 text-sm text-zinc-400">85% creator / 10% platform / 5% charity. Premium VOD and streams stay gated.</p>
            <p className="mt-2 font-mono text-xs text-[#00ff9d]">Ledger creator total {dashboard.data?.creator.totals.creator ?? 0} SKY444T</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" disabled={!sandbox || !isAuthenticated} onClick={() => creatorOffer.mutate({ creatorId: 1, offerId: "creator-tip" })}>Sandbox tip</Button>
              <Button size="sm" variant="outline" disabled={!sandbox || !isAuthenticated} onClick={() => creatorOffer.mutate({ creatorId: 1, offerId: "premium-vod" })}>Premium VOD</Button>
            </div>
            {!sandbox && <p className="mt-2 text-xs text-[#f59e0b]">Creator checkout fail-closed while ENABLE_FINANCIAL_FEATURES is false.</p>}
          </div>
          <div className="cyber-card p-5">
            <h2 className="flex items-center gap-2 font-semibold"><GraduationCap className="h-4 w-4 text-[#00ff9d]" /> Sky School tiers</h2>
            <div className="mt-3 space-y-2">
              {(school.data?.tiers ?? []).map((tier) => (
                <div key={tier.id} className="border border-[#00ff9d]/15 p-3">
                  <div className="flex items-center justify-between text-sm">
                    <span>{tier.label}</span>
                    <span className="font-mono text-xs">{tier.priceCents === 0 ? "Free" : `${tier.priceSky444t} SKY444T`}</span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">{tier.summary}</p>
                  {tier.id !== "core" && (
                    <Button className="mt-2" size="sm" disabled={!sandbox || !isAuthenticated || checkoutSchool.isPending} onClick={() => checkoutSchool.mutate({ tierId: tier.id as "pro" | "certification" })}>
                      {sandbox ? "Sandbox checkout" : "Checkout fail-closed"}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="cyber-card p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Recycle className="h-4 w-4 text-[#00ff9d]" /> SKY444T treasury circulation and sink velocity</h2>
          <p className="mt-1 text-xs text-zinc-500">The 1,000,000 supply stays balanced by recycling most sink spend and burning a minority share. No fiat cash-out.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div><div className="text-xs text-zinc-500">Circulating</div><div className="font-mono text-[#00ff9d]">{treasury?.circulating?.toLocaleString() ?? 0}</div></div>
            <div><div className="text-xs text-zinc-500">Remaining</div><div className="font-mono text-[#00ff9d]">{treasury?.remaining?.toLocaleString() ?? SKY444T_TOKEN.totalSupply}</div></div>
            <div><div className="text-xs text-zinc-500">Recycled</div><div className="font-mono">{treasury?.recycled?.toLocaleString() ?? 0}</div></div>
            <div><div className="text-xs text-zinc-500">Burned</div><div className="font-mono text-[#f59e0b]">{treasury?.burned?.toLocaleString() ?? 0}</div></div>
            <div><div className="text-xs text-zinc-500">Sink velocity</div><div className="font-mono">{treasury?.sinkVelocity ?? 0}</div></div>
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-2 lg:grid-cols-5">
            {(dashboard.data?.sinks ?? []).map((sink) => (
              <button key={sink.id} disabled={!sandbox || !isAuthenticated} onClick={() => spendSink.mutate({ sinkId: sink.id })} className="border border-[#00ff9d]/15 p-3 text-left disabled:opacity-40">
                <div className="text-sm font-medium">{sink.label}</div>
                <div className="text-xs text-zinc-500">{sink.costSky444t} SKY444T · {sink.summary}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 text-sm">
          <Link href="/ecosystem" className="text-[#00ff9d] underline">Back to ecosystem</Link>
          <Link href="/marketplace" className="text-[#00ff9d] underline">Super Shop</Link>
          <Link href="/token-store" className="text-[#00ff9d] underline">Token store</Link>
          <Link href="/sky-school" className="text-[#00ff9d] underline">Sky School</Link>
          <Link href="/video" className="text-[#00ff9d] underline">Video and live</Link>
          <Link href="/gaming-for-charity" className="text-[#00ff9d] underline">Charity wager split</Link>
          <Link href="/boards" className="text-[#f59e0b] underline">Imageboards</Link>
        </div>
        {!isAuthenticated && <p className="text-sm text-zinc-500">Sign in with PGP to record sandbox sinks, tips, or school checkout. Public ledger totals remain visible.</p>}
        <Input readOnly value={SKY444T_TOKEN.disclaimer} className="font-mono text-xs text-[#f59e0b]" />
      </div>
    </div>
  );
}
