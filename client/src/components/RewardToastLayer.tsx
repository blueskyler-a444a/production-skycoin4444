import { useEffect, useState } from "react";
import { subscribeRewardBursts, type RewardBurst } from "@/lib/rewardFx";

export function RewardToastLayer() {
  const [bursts, setBursts] = useState<RewardBurst[]>([]);

  useEffect(() => subscribeRewardBursts((burst) => {
    setBursts((current) => [...current.slice(-4), burst]);
    window.setTimeout(() => {
      setBursts((current) => current.filter((item) => item.id !== burst.id));
    }, 1600);
  }), []);

  if (bursts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-24 z-[140] flex flex-col items-center gap-2 px-3" aria-live="polite">
      {bursts.map((burst) => (
        <div key={burst.id} className="reward-float rounded-full border border-[#00ff9d]/40 bg-[#07090d]/92 px-3 py-1.5 font-mono text-xs text-[#00ff9d] shadow-lg shadow-[#00ff9d]/10">
          {burst.sky444t ? <span>+{burst.sky444t} SKY444T</span> : null}
          {burst.sky444t && burst.xp ? <span className="mx-1 text-zinc-500">·</span> : null}
          {burst.xp ? <span className="text-amber-200">+{burst.xp} XP</span> : null}
          {burst.label ? <span className="ml-2 text-zinc-300">{burst.label}</span> : null}
        </div>
      ))}
    </div>
  );
}
