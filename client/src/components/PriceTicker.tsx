export function PriceTicker() {
  return (
    <div
      className="w-full border-b border-white/5 bg-black/40 backdrop-blur-sm"
      role="status"
    >
      <div className="flex items-center justify-center px-4 py-2 text-center text-xs font-mono text-white/60">
        Market data unavailable — no verified price source is connected. Displayed values are not live quotes.
      </div>
    </div>
  );
}
