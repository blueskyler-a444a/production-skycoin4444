import { trpc } from "@/lib/trpc";

export function UnifiedProfitCard({ title = "Unified Profit & Margin Breakdown" }: { title?: string }) {
  const unified = trpc.dropship.unifiedProfit.useQuery();
  const ai = trpc.dropship.aiEconomics.useQuery();
  const data = unified.data;
  const streams = data?.streams ?? [];

  return (
    <div className="rounded-2xl border border-[#00ff9d]/20 bg-[#0b1016] p-4 sm:p-5">
      <h2 className="text-lg font-semibold text-[#00ff9d]">{title}</h2>
      <p className="mt-1 text-xs leading-5 text-zinc-500">
        Combined sandbox/modeled margin across Charity Wager, Super Shop dropship, HOPE AI, Sky School, and Boards & Social.
        SKY444T utility value is $0.44 per credit inside the platform. Stripe figures are test-mode unless live keys are configured.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div><div className="text-xs text-zinc-500">Gross utility</div><div className="font-mono text-[#00ff9d]">${data?.totals.grossUtilityUsd.toFixed(2) ?? "0.00"}</div></div>
        <div><div className="text-xs text-zinc-500">Supplier / AI cost</div><div className="font-mono text-amber-300">${data?.totals.providerOrSupplierCostUsd.toFixed(2) ?? "0.00"}</div></div>
        <div><div className="text-xs text-zinc-500">Charity allocation</div><div className="font-mono">${data?.totals.charityUtilityUsd.toFixed(2) ?? "0.00"}</div></div>
        <div><div className="text-xs text-zinc-500">Net margin</div><div className="font-mono text-cyan-300">${data?.totals.netMarginUsd.toFixed(2) ?? "0.00"}</div></div>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5" data-testid="five-pillar-margin-cards">
        {streams.map((stream) => (
          <article key={stream.id} className="rounded-xl border border-white/10 p-3">
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#00ff9d]">{stream.label}</p>
            <dl className="mt-2 space-y-1 font-mono text-[11px]">
              <div className="flex justify-between gap-2"><dt className="text-zinc-500">Revenue</dt><dd className="text-[#00ff9d]">${stream.grossUtilityUsd.toFixed(2)}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-zinc-500">Cost</dt><dd className="text-amber-300">${stream.providerOrSupplierCostUsd.toFixed(2)}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-zinc-500">Net margin</dt><dd className="text-cyan-300">${stream.netMarginUsd.toFixed(2)}</dd></div>
            </dl>
            <p className="mt-2 text-[11px] leading-4 text-zinc-500">{stream.notes}</p>
          </article>
        ))}
      </div>
      <div className="mt-4 space-y-2">
        {streams.map((stream) => (
          <div key={`${stream.id}-detail`} className="rounded-xl border border-white/10 p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-zinc-100">{stream.label}</span>
              <span className="font-mono text-[#00ff9d]">margin ${stream.netMarginUsd.toFixed(4)}</span>
            </div>
            <p className="mt-1 text-zinc-500">{stream.notes}</p>
            <p className="mt-1 font-mono text-zinc-400">
              gross ${stream.grossUtilityUsd.toFixed(4)} · cost ${stream.providerOrSupplierCostUsd.toFixed(4)} · events {stream.eventCount}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-xl border border-cyan-500/20 p-3 text-xs text-cyan-100/80">
        <div className="font-semibold text-cyan-200">HOPE AI Unit Economics</div>
        <p className="mt-1 break-all font-mono">
          tokens {ai.data?.totalTokens ?? 0} · Groq ${ai.data?.estimatedGroqCostUsd.toFixed(6) ?? "0"} · billed ${ai.data?.billedUsd.toFixed(6) ?? "0"} · margin ${ai.data?.netMarginUsd.toFixed(6) ?? "0"}
        </p>
      </div>
      <p className="mt-3 text-[11px] text-amber-200/80">{data?.disclaimer}</p>
    </div>
  );
}
