import { Link } from "wouter";
import { PLANNED_INTEGRATIONS, TRADING_FOOTER_DISCLAIMER } from "@shared/trading-center";

export default function TradingIntegrations() {
  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white" data-testid="trading-integrations">
      <div className="mx-auto max-w-3xl space-y-4 px-3 py-6 pb-36">
        <p className="font-mono text-[10px] tracking-[0.24em] text-amber-300">PLANNED · PHASE 5</p>
        <h1 className="text-3xl font-black">Broker and exchange integrations</h1>
        <p className="text-sm text-white/60">Real trading requires legal and compliance review. Nothing on this page can place, route, or custody a live order.</p>
        {PLANNED_INTEGRATIONS.map((item) => (
          <div key={item.id} className="rounded-3xl border border-white/10 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{item.name}</h2>
              <span className="rounded-full border border-amber-300/30 px-2 py-0.5 text-[10px] uppercase text-amber-200">Planned</span>
            </div>
            <p className="mt-2 text-sm text-white/55">{item.note}</p>
          </div>
        ))}
        <Link href="/crypto" className="inline-block text-sm text-cyan-200 underline">Back to Sky Trading Center</Link>
        <p className="text-center text-[11px] text-amber-100">{TRADING_FOOTER_DISCLAIMER}</p>
      </div>
    </div>
  );
}
