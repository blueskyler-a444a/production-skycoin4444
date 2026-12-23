import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";

export function Sky444tTreasuryBanner({ compact = false }: { compact?: boolean }) {
  const { data } = trpc.ecosystemPillars.treasury.useQuery(undefined, { refetchOnWindowFocus: false });
  const remaining = data?.remaining ?? SKY444T_TOKEN.totalSupply;
  const distributed = data?.distributed ?? 0;
  const balance = data?.userBalance ?? 0;
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-2xl border border-cyan-500/20 bg-[#070b10] p-3 font-mono text-xs text-cyan-100/80 sm:p-4">
      <button
        type="button"
        className="flex w-full flex-wrap items-center gap-2 text-left"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        data-testid="sky444t-disclaimer-pill"
      >
        <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-300">
          {SKY444T_TOKEN.symbol} · $0 testnet · $0.44 utility
        </span>
        <span className="text-emerald-300">Sepolia {SKY444T_TOKEN.chainId}</span>
        <span className="ml-auto text-[10px] text-zinc-500">{open ? "Hide details" : "Show details"}</span>
      </button>
      {open && (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <a className="text-cyan-300 underline" href={SKY444T_TOKEN.etherscanContract} target="_blank" rel="noreferrer">
              Contract
            </a>
            <a className="text-cyan-300 underline" href={SKY444T_TOKEN.etherscanTreasury} target="_blank" rel="noreferrer">
              Treasury wallet
            </a>
          </div>
          <p className="mb-3 mt-2 text-[11px] text-white/50">{SKY444T_TOKEN.disclaimer}</p>
          <div className={`grid gap-2 ${compact ? "grid-cols-2" : "grid-cols-2 md:grid-cols-4"}`}>
            <div><div className="text-white/40">Supply</div><div className="text-cyan-300">{SKY444T_TOKEN.totalSupply.toLocaleString()}</div></div>
            <div><div className="text-white/40">Rewards 250k left</div><div className="text-emerald-300">{(data?.communityRewardsRemaining ?? 250_000).toLocaleString()}</div></div>
            <div><div className="text-white/40">Store 750k left</div><div className="text-cyan-300">{(data?.tokenStoreRemaining ?? 750_000).toLocaleString()}</div></div>
            <div><div className="text-white/40">Remaining pool</div><div className="text-emerald-300">{remaining.toLocaleString()}</div></div>
            <div><div className="text-white/40">Distributed</div><div className="text-amber-300">{distributed.toLocaleString()}</div></div>
            <div><div className="text-white/40">Your balance</div><div className="text-white">{balance.toLocaleString()} {SKY444T_TOKEN.symbol}</div></div>
          </div>
        </>
      )}
    </div>
  );
}
