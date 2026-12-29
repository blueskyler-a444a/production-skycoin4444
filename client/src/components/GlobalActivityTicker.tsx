import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { Radio, X } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

const DISMISS_KEY = "sky4444.activityTicker.dismissed";

export function GlobalActivityTicker() {
  const { isAuthenticated } = useAuth();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [index, setIndex] = useState(0);
  const ticker = trpc.activity.getLiveTicker.useQuery({ limit: 16 }, { refetchInterval: 5000, enabled: !dismissed });
  const utils = trpc.useUtils();
  const congratulate = trpc.activity.congratulate.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Congrats sent with a +1 SKY444T tip.");
        utils.activity.getLiveTicker.invalidate();
      }
    },
    onError: () => toast.error("Sign in to congratulate this highlight."),
  });

  const items = ticker.data?.items ?? [];
  const current = items[index % Math.max(items.length, 1)];

  useEffect(() => {
    document.documentElement.style.setProperty("--activity-ticker-offset", dismissed ? "0px" : "2.35rem");
    return () => {
      document.documentElement.style.setProperty("--activity-ticker-offset", "0px");
    };
  }, [dismissed]);

  useEffect(() => {
    if (items.length < 2) return;
    const timer = window.setInterval(() => setIndex((value) => value + 1), 4200);
    return () => window.clearInterval(timer);
  }, [items.length]);

  const label = useMemo(() => {
    if (!current) return "Watching live charity wins, spoils, raffles, boards, and boss goals…";
    return current.headline.replace(/^\/([a-z0-9-]+)\/ highlight:/i, "$1 highlight:");
  }, [current]);

  if (dismissed) return null;

  return (
    <div
      className="sticky top-14 z-40 overflow-x-hidden border-b border-cyan-400/20 bg-[#07090d]/95 backdrop-blur"
      data-testid="global-activity-ticker"
    >
      <div className="mx-auto flex max-w-7xl min-w-0 items-center gap-2 px-3 py-1.5">
        <span className="flex shrink-0 items-center gap-1 font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300">
          <Radio className="h-3 w-3 animate-pulse" />
          Live
        </span>
        <div className="min-w-0 flex-1 overflow-hidden">
          {current?.href ? (
            <Link href={current.href} className="block truncate font-mono text-[11px] text-zinc-200 hover:text-cyan-200">
              {label}
            </Link>
          ) : (
            <p className="truncate font-mono text-[11px] text-zinc-200">{label}</p>
          )}
        </div>
        {current?.canCongratulate && current.actorUserId ? (
          <button
            type="button"
            className="shrink-0 rounded-full border border-[#00ff9d]/40 px-2 py-0.5 font-mono text-[10px] text-[#00ff9d] disabled:opacity-50"
            disabled={!isAuthenticated || congratulate.isPending}
            onClick={() => congratulate.mutate({ tickerId: current.id })}
            data-testid="ticker-congratulate"
          >
            Congratulate / Tip +1
          </button>
        ) : null}
        <button
          type="button"
          aria-label="Dismiss live activity ticker"
          className="shrink-0 rounded-md p-1 text-zinc-500 hover:text-white"
          onClick={() => {
            setDismissed(true);
            try { sessionStorage.setItem(DISMISS_KEY, "1"); } catch { /* ignore */ }
          }}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
