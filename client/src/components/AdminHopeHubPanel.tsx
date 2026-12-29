import { trpc } from "@/lib/trpc";

export function AdminHopeHubPanel() {
  const dashboard = trpc.sprint105.hubCostDashboard.useQuery();
  const features = Object.entries(dashboard.data?.byFeature ?? {});
  return (
    <section className="cyber-card space-y-3 p-5" data-testid="admin-hope-cost-dashboard">
      <h2 className="font-mono text-sm text-[#00ff9d]">HOPE AI cost dashboard</h2>
      <p className="text-xs text-zinc-400">Tokens and estimated provider dollars for {dashboard.data?.day ?? "today"}. Keys are never shown.</p>
      <p className="font-mono text-xs text-zinc-300">
        Total tokens: {dashboard.data?.tokens ?? 0} · estimated ${ (dashboard.data?.estimatedUsd ?? 0).toFixed(6) }
      </p>
      {features.length === 0 && <p className="text-xs text-zinc-500">No HOPE hub usage recorded today.</p>}
      {features.map(([feature, row]) => (
        <p key={feature} className="font-mono text-xs text-zinc-300">
          {feature}: {row.tokens} tokens · ${row.estimatedUsd.toFixed(6)} · {row.requests} requests
        </p>
      ))}
    </section>
  );
}
