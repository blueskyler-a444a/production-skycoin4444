import { useMemo, useState } from "react";
import { CheckCircle2, Globe, Share2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { IMPACT_CATEGORIES, SPRINT82_DISCLAIMER } from "@shared/sprint82";

export default function ImpactMap() {
  const overview = trpc.impactMap.overview.useQuery(undefined, { refetchInterval: 10000 });
  const verify = trpc.impactMap.verify.useMutation();
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [verified, setVerified] = useState<Record<string, string>>({});
  const selected = useMemo(
    () => overview.data?.regions.find((region) => region.id === selectedRegion) ?? null,
    [overview.data?.regions, selectedRegion],
  );

  const shareImpact = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "/impact-map";
    try {
      if (navigator.share) await navigator.share({ title: "SKYCOIN4444 Proof of Charity Impact", url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Impact map link copied.");
      }
    } catch {
      toast.error("Share was cancelled.");
    }
  };

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden pb-28 text-white">
      <section aria-label="Public proof of charity impact map" className="container mx-auto max-w-6xl space-y-6 px-4 py-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs tracking-[0.25em] text-emerald-300">PGP-SIGNED · SHA-256 RECEIPTS</p>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">Proof of Charity Impact Map</h1>
            <p className="mt-2 max-w-2xl text-sm text-white/60">
              Public receipt explorer for sandbox charity impact. Totals come from stored events only. SKY444T remains a $0 Sepolia testnet token and a $0.44 modeled utility credit.
            </p>
          </div>
          <button type="button" onClick={() => void shareImpact()} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 text-sm">
            <Share2 className="h-4 w-4" /> Share Impact
          </button>
        </header>
        <p className="text-xs text-zinc-500">{overview.data?.disclaimer ?? SPRINT82_DISCLAIMER}</p>

        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Impact points", value: overview.data?.totals.impactPoints ?? 0 },
            { label: "SKY444T recorded", value: overview.data?.totals.amountSky444t ?? 0 },
            { label: "Signed receipts", value: overview.data?.totals.receipts ?? 0 },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-white/10 p-3 text-center">
              <p className="text-xl font-black text-emerald-300">{stat.value}</p>
              <p className="text-[11px] text-zinc-400">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 p-4 lg:col-span-2" style={{ minHeight: 280 }}>
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(rgba(0,255,157,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,157,0.15) 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
            <div className="relative flex items-center gap-2">
              <Globe className="h-4 w-4 text-emerald-300" />
              <h2 className="font-bold">Regional impact</h2>
            </div>
            <div className="relative mt-4 h-56">
              {(overview.data?.regions ?? []).map((region) => {
                const x = ((region.lng + 180) / 360) * 100;
                const y = ((90 - region.lat) / 180) * 100;
                const size = 10 + Math.min(22, region.impactPoints);
                return (
                  <button
                    key={region.id}
                    type="button"
                    aria-label={`${region.label} impact`}
                    onClick={() => setSelectedRegion(region.id)}
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-300/50 bg-emerald-400/30"
                    style={{ left: `${x}%`, top: `${y}%`, width: size, height: size }}
                  />
                );
              })}
            </div>
            {selected ? <p className="relative text-sm text-emerald-100">{selected.label}: {selected.impactPoints} impact points across {selected.receipts} receipts.</p> : <p className="relative text-xs text-zinc-400">Tap a region node to inspect stored impact.</p>}
          </div>
          <div className="space-y-2">
            <h2 className="font-bold">Category breakdown</h2>
            {(overview.data?.categories ?? IMPACT_CATEGORIES.map((category) => ({ ...category, impactPoints: 0, amountSky444t: 0, receipts: 0 }))).map((category) => (
              <div key={category.id} className="rounded-xl border border-white/10 p-3">
                <p className="text-sm font-semibold">{category.label}</p>
                <p className="text-xs text-zinc-400">{category.impactPoints} pts · {category.amountSky444t} SKY444T · {category.receipts} receipts</p>
              </div>
            ))}
          </div>
        </div>

        <section aria-label="Receipt explorer" className="space-y-3">
          <h2 className="text-lg font-bold">Receipt explorer</h2>
          {(overview.data?.receipts ?? []).length === 0 ? (
            <p className="rounded-2xl border border-white/10 p-4 text-sm text-zinc-400">No signed charity receipts are stored yet. Tips, arcade rounds, lessons, chests, and bounty charity splits will appear here.</p>
          ) : overview.data?.receipts.map((receipt) => (
            <article key={receipt.batchId} className="rounded-2xl border border-white/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{receipt.category} · {receipt.regionLabel}</p>
                <p className="text-xs text-zinc-400">{new Date(receipt.signedAt).toUTCString()}</p>
              </div>
              <p className="mt-2 break-all font-mono text-[11px] text-cyan-200">SHA-256 {receipt.sha256}</p>
              <p className="mt-1 text-xs text-zinc-400">{receipt.impactPoints} impact pts · {receipt.amountSky444t} SKY444T · {receipt.hasPgpSignature ? "PGP signature stored" : "PGP signature missing"}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-1 rounded-lg bg-emerald-300 px-3 text-xs font-semibold text-slate-950"
                  onClick={async () => {
                    const result = await verify.mutateAsync({ batchId: receipt.batchId });
                    setVerified((current) => ({ ...current, [receipt.batchId]: result.message }));
                    if (result.success) toast.success("Receipt verified.");
                    else toast.error(result.message);
                  }}
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Verify Receipt
                </button>
                <button type="button" className="inline-flex h-10 items-center gap-1 rounded-lg border border-white/15 px-3 text-xs" onClick={() => void shareImpact()}>
                  <Share2 className="h-3.5 w-3.5" /> Share Impact
                </button>
              </div>
              {verified[receipt.batchId] ? <p className="mt-2 inline-flex items-center gap-1 text-xs text-emerald-200"><CheckCircle2 className="h-3.5 w-3.5" /> {verified[receipt.batchId]}</p> : null}
            </article>
          ))}
        </section>
      </section>
    </div>
  );
}
