import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { Check, Circle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  ONBOARDING_DISMISS_KEY,
  ONBOARDING_HOPE_KEY,
  ONBOARDING_SHOP_KEY,
  markOnboardingFlag,
  readOnboardingFlag,
} from "@/lib/rewardFx";

export function FirstTimePgpOnboarding() {
  const { isAuthenticated } = useAuth();
  const quests = trpc.engagement.quests.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 8000 });
  const hud = trpc.engagement.hud.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 8000 });
  const history = trpc.ecosystemPillars.wagerHistory.useQuery(undefined, { enabled: isAuthenticated });
  const treasury = trpc.ecosystemPillars.treasury.useQuery(undefined, { enabled: isAuthenticated });
  const [dismissed, setDismissed] = useState(() => readOnboardingFlag(ONBOARDING_DISMISS_KEY));
  const [hopeAsked, setHopeAsked] = useState(() => readOnboardingFlag(ONBOARDING_HOPE_KEY));
  const [shopVisited, setShopVisited] = useState(() => readOnboardingFlag(ONBOARDING_SHOP_KEY));

  useEffect(() => {
    const sync = () => {
      setHopeAsked(readOnboardingFlag(ONBOARDING_HOPE_KEY));
      setShopVisited(readOnboardingFlag(ONBOARDING_SHOP_KEY));
      setDismissed(readOnboardingFlag(ONBOARDING_DISMISS_KEY));
    };
    window.addEventListener("focus", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("focus", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const steps = useMemo(() => {
    const questList = quests.data?.quests ?? [];
    const signin = questList.find((quest) => quest.id === "signin");
    const arcade = questList.find((quest) => quest.id === "arcade");
    const explore = questList.find((quest) => quest.id === "explore");
    return [
      {
        id: "daily",
        label: "Claim Free Daily SKY444T",
        href: "/dashboard",
        done: Boolean(signin?.claimed) || (treasury.data?.userBalance ?? 0) > 0,
      },
      {
        id: "wager",
        label: "Try a Charity Wager",
        href: "/gaming-for-charity",
        done: Boolean(arcade?.completed) || (history.data?.length ?? 0) > 0 || (hud.data?.winStreak ?? 0) > 0,
      },
      {
        id: "hope",
        label: "Ask HOPE AI",
        href: "/hope-ai",
        done: hopeAsked,
      },
      {
        id: "shop",
        label: "Explore Super Shop",
        href: "/marketplace",
        done: shopVisited || Boolean(explore?.completed) || (explore?.progress ?? 0) > 0,
      },
    ];
  }, [quests.data, treasury.data, history.data, hud.data, hopeAsked, shopVisited]);

  const complete = steps.every((step) => step.done);
  if (!isAuthenticated || dismissed) return null;

  return (
    <section
      className="mx-auto mb-6 w-full max-w-3xl rounded-2xl border border-[#00ff9d]/25 bg-[#07090d]/90 p-4 text-left"
      data-testid="pgp-onboarding-strip"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] tracking-[0.22em] text-[#00ff9d]">FIRST-TIME PGP ONBOARDING</p>
          <p className="mt-1 text-sm text-zinc-300">Four short loops. Sandbox SKY444T only · $0 cash-out.</p>
        </div>
        {complete && (
          <button
            type="button"
            className="rounded-full border border-white/15 px-3 py-1 font-mono text-[11px] text-zinc-300"
            onClick={() => {
              markOnboardingFlag(ONBOARDING_DISMISS_KEY);
              setDismissed(true);
            }}
          >
            Dismiss
          </button>
        )}
      </div>
      <ol className="mt-3 grid gap-2 sm:grid-cols-2">
        {steps.map((step, index) => (
          <li key={step.id}>
            <Link
              href={step.href}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
                step.done ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-100" : "border-white/10 text-zinc-200 hover:border-[#00ff9d]/40"
              }`}
            >
              {step.done ? <Check className="h-4 w-4 shrink-0 text-emerald-300" /> : <Circle className="h-4 w-4 shrink-0 text-zinc-500" />}
              <span className="min-w-0">
                {index + 1}. {step.label}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
