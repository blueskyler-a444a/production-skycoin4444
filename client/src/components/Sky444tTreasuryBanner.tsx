import { trpc } from "@/lib/trpc";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";

export function Sky444tTreasuryBanner({ compact = false }: { compact?: boolean }) {
  const { data } = trpc.ecosystemPillars.treasury.useQuery(undefined, { refetchOnWindowFocus: false });
  const remaining = data?.remaining ?? SKY444T_TOKEN.totalSupply;
  const distributed = data?.distributed ?? 0;
  const balance = data?.userBalance ?? 0;

  return (
    <div className="rounded-2xl border border-cyan-500/20 bg-[#070b10] p-4 font-mono text-xs text-cyan-100/80">
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-300">
          {SKY444T_TOKEN.symbol} · $0 testnet · $0.44 utility
        </span>
        <span className="text-emerald-300">Sepolia {SKY444T_TOKEN.chainId}</span>
        <a className="text-cyan-300 underline" href={SKY444T_TOKEN.etherscanContract} target="_blank" rel="noreferrer">
          Contract
        </a>
        <a className="text-cyan-300 underline" href={SKY444T_TOKEN.etherscanTreasury} target="_blank" rel="noreferrer">
          Treasury wallet
        </a>
      </div>
      <p className="text-[11px] text-white/50 mb-3">{SKY444T_TOKEN.disclaimer}</p>
      <div className={`grid gap-2 ${compact ? "grid-cols-2" : "grid-cols-2 md:grid-cols-4"}`}>
        <div><div className="text-white/40">Supply</div><div className="text-cyan-300">{SKY444T_TOKEN.totalSupply.toLocaleString()}</div></div>
        <div><div className="text-white/40">Rewards 250k left</div><div className="text-emerald-300">{(data?.communityRewardsRemaining ?? 250_000).toLocaleString()}</div></div>
        <div><div className="text-white/40">Store 750k left</div><div className="text-cyan-300">{(data?.tokenStoreRemaining ?? 750_000).toLocaleString()}</div></div>
        <div><div className="text-white/40">Remaining pool</div><div className="text-emerald-300">{remaining.toLocaleString()}</div></div>
        <div><div className="text-white/40">Distributed</div><div className="text-amber-300">{distributed.toLocaleString()}</div></div>
        <div><div className="text-white/40">Your balance</div><div className="text-white">{balance.toLocaleString()} {SKY444T_TOKEN.symbol}</div></div>
      </div>
    </div>
  );
}
