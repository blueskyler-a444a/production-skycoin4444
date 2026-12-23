import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

export function TipGoalBar({ creatorId, compact = false }: { creatorId: number; compact?: boolean }) {
  const goal = trpc.tipGoals.active.useQuery({ creatorId }, { refetchInterval: 4000 });
  const [celebrate, setCelebrate] = useState(false);
  const data = goal.data;

  useEffect(() => {
    if (data?.unlocked) {
      setCelebrate(true);
      const timer = window.setTimeout(() => setCelebrate(false), 2400);
      return () => window.clearTimeout(timer);
    }
  }, [data?.unlocked, data?.id]);

  if (!data) return null;
  return (
    <div className={`relative overflow-hidden rounded-xl border border-[#00ff9d]/25 bg-[#00ff9d]/5 ${compact ? "p-2" : "p-3"}`} data-testid="tip-goal-bar">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-semibold text-white">{data.title}</p>
        <p className="font-mono text-[11px] text-[#00ff9d]">{data.currentAmount}/{data.targetAmount} SKY444T</p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#00ff9d] via-cyan-300 to-[#f59e0b] shadow-[0_0_12px_rgba(0,255,157,0.7)] transition-all duration-500"
          style={{ width: `${data.progressPercent}%` }}
        />
      </div>
      {!compact && <p className="mt-2 text-[11px] text-zinc-400">{data.rewardDescription}{data.charityCause ? ` · ${data.charityCause}` : ""}</p>}
      {celebrate && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40 text-xs font-mono text-[#f59e0b]" data-testid="tip-goal-celebration">
          Milestone unlocked
        </div>
      )}
    </div>
  );
}
