import { useMemo, useState } from "react";
import { COMMUNITY_CAUSES } from "@shared/good-karma";
import {
  CHARITY_PLEDGE_DEFAULT_AMOUNT,
  CHARITY_PLEDGE_DISCLAIMER,
  CHARITY_PLEDGE_MAX,
  CHARITY_PLEDGE_MIN,
  computeCharityPledgeImpact,
  parsePledgeSearch,
} from "@shared/charity-pledge";
import { CharityPledgeCard } from "@/components/CharityPledgeCard";

function initialFromLocation() {
  if (typeof window === "undefined") {
    return computeCharityPledgeImpact(CHARITY_PLEDGE_DEFAULT_AMOUNT, "clean-water");
  }
  return parsePledgeSearch(window.location.search);
}

export function CharityImpactCalculator() {
  const seed = initialFromLocation();
  const [amount, setAmount] = useState(seed.amountSky444t);
  const [causeId, setCauseId] = useState(seed.causeId);
  const impact = useMemo(() => computeCharityPledgeImpact(amount, causeId), [amount, causeId]);

  return (
    <section className="space-y-4 overflow-x-hidden" data-testid="charity-impact-calculator" aria-labelledby="charity-impact-calculator-heading">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-300">Honest modeled impact</p>
        <h2 id="charity-impact-calculator-heading" className="mt-1 text-2xl font-black text-white">Charity Impact Calculator</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400">{CHARITY_PLEDGE_DISCLAIMER}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <div className="space-y-4 rounded-2xl border border-white/10 p-4">
          <label className="block text-sm text-zinc-300">
            SKY444T testnet utility credits
            <input
              type="range"
              min={CHARITY_PLEDGE_MIN}
              max={CHARITY_PLEDGE_MAX}
              value={amount}
              onChange={(event) => setAmount(Number(event.target.value))}
              className="mt-2 w-full"
              aria-label="Pledge amount in SKY444T"
              data-testid="charity-pledge-amount"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min={CHARITY_PLEDGE_MIN}
              max={CHARITY_PLEDGE_MAX}
              value={amount}
              onChange={(event) => setAmount(Number(event.target.value))}
              className="h-9 w-28 rounded-md border border-white/10 bg-black/40 px-2 font-mono text-sm"
              aria-label="Pledge amount number"
            />
            <span className="font-mono text-xs text-amber-200">{impact.amountSky444t} SKY444T · {impact.modeledUsd} modeled USD</span>
          </div>
          <div className="flex flex-wrap gap-2" role="listbox" aria-label="Community cause">
            {COMMUNITY_CAUSES.map((cause) => (
              <button
                key={cause.id}
                type="button"
                role="option"
                aria-selected={cause.id === causeId}
                onClick={() => setCauseId(cause.id)}
                className={`rounded-full border px-3 py-1 text-xs ${cause.id === causeId ? "border-emerald-300 text-emerald-200" : "border-white/10 text-zinc-400"}`}
              >
                {cause.name}
              </button>
            ))}
          </div>
          <dl className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 p-3">
              <dt className="text-xs text-zinc-500">Modeled units</dt>
              <dd className="mt-1 font-mono text-lg text-white">{impact.modeledUnits} {impact.unit}</dd>
            </div>
            <div className="rounded-xl border border-white/10 p-3">
              <dt className="text-xs text-zinc-500">Published rate</dt>
              <dd className="mt-1 font-mono text-lg text-white">{impact.perSky444t} per SKY444T</dd>
            </div>
          </dl>
        </div>
        <CharityPledgeCard amountSky444t={impact.amountSky444t} causeId={impact.causeId} />
      </div>
    </section>
  );
}
