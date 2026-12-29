import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { emitRewardBurst } from "@/lib/rewardFx";
import { toast } from "sonner";

const HIDDEN = new Set(["/login", "/signup", "/pgp-login", "/register"]);

function isMobileViewport() {
  return typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
}

function overlapsFixedBottomUi(location: string) {
  return location.startsWith("/game/") || location.startsWith("/hope") || location === "/ai" || location === "/arcade";
}

export function StarterQuestWidget() {
  const { isAuthenticated } = useAuth();
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState(() => isMobileViewport() || overlapsFixedBottomUi(location));
  const progress = trpc.quests.getStarterProgress.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 8000 });
  const claim = trpc.quests.claimStarterStep.useMutation();
  const utils = trpc.useUtils();

  useEffect(() => {
    if (isMobileViewport() || overlapsFixedBottomUi(location)) setCollapsed(true);
  }, [location]);

  if (!isAuthenticated || HIDDEN.has(location) || !progress.data?.visible) return null;

  const data = progress.data;
  const pct = Math.round((data.claimedCount / data.steps.length) * 100);
  const raised = overlapsFixedBottomUi(location);

  return (
    <aside
      className={`fixed right-3 z-40 w-[min(20rem,calc(100vw-1.5rem))] overflow-x-hidden rounded-2xl border border-[#00ff9d]/25 bg-[#07090d]/95 p-3 shadow-xl md:bottom-6 md:right-24 ${raised ? "bottom-[9.5rem]" : "bottom-[5.75rem]"}`}
      data-testid="starter-quest-widget"
    >
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="text-left" onClick={() => setCollapsed((value) => !value)}>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#00ff9d]">60-second starter</p>
          <p className="text-sm font-semibold text-white">{data.claimedCount}/5 claimed · {data.totalSky444t} SKY444T</p>
        </button>
        <button type="button" className="text-xs text-white/50" onClick={() => setCollapsed((value) => !value)}>
          {collapsed ? "Open" : "Hide"}
        </button>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-white/10">
        <div className="h-1.5 rounded-full bg-[#00ff9d]" style={{ width: `${pct}%` }} />
      </div>
      {!collapsed && (
        <ol className="mt-3 space-y-2">
          {data.steps.map((step, index) => (
            <li key={step.id} className="rounded-xl border border-white/10 p-2">
              <p className="text-xs font-medium text-white">{index + 1}. {step.title}</p>
              <p className="text-[11px] text-white/45">{step.summary} · +{step.rewardSky444t} SKY444T</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link href={step.href} className="rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-cyan-200">Go</Link>
                {step.completed && !step.claimed && (
                  <button
                    type="button"
                    className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] text-amber-100"
                    onClick={() => {
                      claim.mutate(
                        { stepId: step.id },
                        {
                          onSuccess: (result) => {
                            if (!result.success) {
                              toast.error(result.message);
                              return;
                            }
                            if (!result.alreadyClaimed) {
                              emitRewardBurst({ sky444t: result.amount, xp: result.xp, label: step.title });
                              toast.success(`+${result.amount} SKY444T · +${result.xp} XP`);
                            }
                            utils.quests.getStarterProgress.invalidate();
                            utils.engagement.hud.invalidate();
                          },
                        },
                      );
                    }}
                  >
                    Claim
                  </button>
                )}
                {step.claimed && <span className="text-[11px] text-emerald-300">Claimed</span>}
                {!step.completed && <span className="text-[11px] text-white/35">Locked</span>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
