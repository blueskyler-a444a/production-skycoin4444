import { useEffect, useRef } from "react";
import { Link } from "wouter";
import { HandHeart } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { celebrate } from "@/lib/celebrationFx";

export function CommunityPotBar({ compact = false }: { compact?: boolean }) {
  const meter = trpc.charityFullCircle.meter.useQuery(undefined, { refetchInterval: 8000 });
  const pot = meter.data?.pot;
  const celebrated = useRef(0);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const unlocked = pot?.unlockedCount ?? 0;
    if (unlocked > celebrated.current && celebrated.current !== 0) {
      celebrate("charity-goal", rootRef.current);
    }
    celebrated.current = unlocked;
  }, [pot?.unlockedCount]);

  return (
    <div
      ref={rootRef}
      className={`relative overflow-hidden border-rose-400/20 bg-rose-500/5 ${compact ? "rounded-xl border px-3 py-2" : "border-b px-3 py-2"}`}
      data-testid="community-pot-bar"
    >
      <div className="mx-auto flex max-w-screen-xl items-center gap-3">
        <HandHeart className="h-4 w-4 shrink-0 text-rose-300" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <Link href="/impact" className="truncate font-semibold text-rose-100">
              Community Pot · {pot?.pot ?? 0} Impact Points
            </Link>
            <span className="shrink-0 font-mono text-rose-200">{pot?.percent ?? 0}%</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-rose-400 to-amber-300" style={{ width: `${pot?.percent ?? 0}%` }} />
          </div>
          {!compact && (
            <p className="mt-1 truncate text-[10px] text-zinc-400">
              {meter.data?.matchHour.live ? "Match Hour 2x is live · " : ""}
              Recognition only · company gifts are listed on /impact
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
