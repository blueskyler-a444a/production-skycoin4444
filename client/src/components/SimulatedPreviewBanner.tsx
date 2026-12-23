export function SimulatedPreviewBanner({ feature }: { feature: string }) {
  return (
    <div
      role="status"
      className="mx-auto mb-4 max-w-5xl rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100"
    >
      {feature} is a simulated preview. It does not use live accounts, balances, or market data.
    </div>
  );
}
