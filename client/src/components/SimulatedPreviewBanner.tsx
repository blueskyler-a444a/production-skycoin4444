export function SimulatedPreviewBanner({ feature }: { feature: string }) {
  return (
    <div
      role="status"
      className="mx-auto mb-4 max-w-5xl rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100"
    >
      <span className="mr-2 rounded-full border border-amber-300/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">Coming soon</span>
      {feature} is a simulated preview. It does not use live accounts, balances, or market data.
    </div>
  );
}
