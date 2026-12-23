import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { Flame, Trophy, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { DailyQuestsPanel } from "@/components/DailyQuestsPanel";
import { useModalLock } from "@/lib/modalLock";
import { KarmaBadge } from "@/components/KarmaBadge";
import { RoundUpToggle } from "@/components/RoundUpToggle";

const HIDDEN_PATHS = new Set(["/login", "/signup"]);

export function EngagementHud() {
  const [location] = useLocation();
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(true);
  const [questsOpen, setQuestsOpen] = useState(false);
  useModalLock(questsOpen);
  const hud = trpc.engagement.hud.useQuery(undefined, { refetchInterval: 8000 });
  const ticker = trpc.engagement.ticker.useQuery({ limit: 8 }, { refetchInterval: 7000 });
  const heartbeat = trpc.engagement.heartbeat.useMutation({
    onSuccess: () => {
      hud.refetch();
    },
  });

  useEffect(() => {
    if (isAuthenticated) heartbeat.mutate();
    // Daily sign-in is counted once per UTC day on the server.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  useEffect(() => {
    setQuestsOpen(false);
  }, [location]);

  useEffect(() => {
    if (!questsOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setQuestsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [questsOpen]);

  const tickerText = useMemo(
    () => (ticker.data ?? []).map((item) => item.message).join("   ·   ") || "Ecosystem ticker warming up…",
    [ticker.data],
  );

  if (HIDDEN_PATHS.has(location)) return null;

  const rank = hud.data?.rank;
  const progress = rank?.progress ?? 0;

  return (
    <>
      <div className="sticky z-40 overflow-x-hidden border-b border-[#00ff9d]/15 bg-[#07090d]/95 backdrop-blur" style={{ top: "calc(3.5rem + var(--activity-ticker-offset, 0px))" }} data-testid="engagement-hud">
        <div className="mx-auto flex max-w-7xl min-w-0 items-center gap-2 px-3 py-1.5">
          <button
            type="button"
            className="shrink-0 font-mono text-[10px] uppercase tracking-[0.18em] text-[#00ff9d]"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "HUD on" : "HUD off"}
          </button>
          {open && (
            <>
              <div className={`flex shrink-0 items-center gap-1 font-mono text-xs text-amber-300 ${(hud.data?.streak ?? 0) > 0 ? "streak-flame-pulse" : ""}`}>
                <Flame className="h-3.5 w-3.5" />
                {hud.data?.streak ?? 0}d
              </div>
              <div className="hidden min-w-[140px] flex-1 sm:block">
                <div className="flex justify-between font-mono text-[10px] text-zinc-400">
                  <span>{rank?.rank.label ?? "Initiate"}</span>
                  <span>{hud.data?.xp ?? 0} XP</span>
                </div>
                <div className="mt-0.5 h-1.5 rounded-full bg-white/10">
                  <div className="h-1.5 rounded-full bg-[#00ff9d] transition-[width] duration-500" style={{ width: `${progress}%` }} />
                </div>
              </div>
              <div className="min-w-0 truncate font-mono text-[11px] text-cyan-200">{hud.data?.sky444tBalance ?? 0} SKY444T</div>
              {isAuthenticated && <span className="hidden sm:inline"><KarmaBadge compact /></span>}
              {isAuthenticated && <span className="hidden lg:inline-flex max-w-[220px]"><RoundUpToggle compact /></span>}
              <button
                type="button"
                className="shrink-0 rounded-full border border-[#f59e0b]/40 px-2 py-0.5 font-mono text-[10px] text-[#f59e0b]"
                onClick={() => setQuestsOpen(true)}
              >
                Quests
              </button>
              {isAuthenticated && (
                <Link href="/settings" className="shrink-0 rounded-full border border-cyan-400/30 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
                  Alerts
                </Link>
              )}
              <div className="hidden min-w-0 flex-1 overflow-hidden md:block">
                <div className="engagement-ticker whitespace-nowrap font-mono text-[10px] text-zinc-400" title={tickerText}>{tickerText} · {tickerText}</div>
              </div>
            </>
          )}
        </div>
      </div>

      {questsOpen && (
        <div className="fixed inset-0 z-[120] flex justify-end bg-black/60 pt-14" onClick={() => setQuestsOpen(false)}>
          <aside className="h-full w-full max-w-md overflow-y-auto border-l border-[#00ff9d]/20 bg-[#07090d] p-4" onClick={(event) => event.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold text-white"><Trophy className="h-4 w-4 text-[#f59e0b]" /> Daily quests</h2>
              <button type="button" onClick={() => setQuestsOpen(false)} aria-label="Close quests"><X className="h-4 w-4 text-zinc-400" /></button>
            </div>
            <DailyQuestsPanel compact onNavigate={() => setQuestsOpen(false)} />
            <p className="mt-4 text-xs text-zinc-500">
              Jump back in: <Link href="/gaming" onClick={() => setQuestsOpen(false)} className="text-[#00ff9d] underline">arcade</Link>
              {" · "}
              <Link href="/dashboard" onClick={() => setQuestsOpen(false)} className="text-[#00ff9d] underline">dashboard</Link>
            </p>
          </aside>
        </div>
      )}
    </>
  );
}
