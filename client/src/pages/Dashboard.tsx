import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";
import { getLoginUrl } from "@/const";
import {
  Users, Bot, GraduationCap, Gamepad2, Store, Heart, Trophy, Radio, Rocket, Brain,
  ChevronRight, Bell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DailyQuestsPanel } from "@/components/DailyQuestsPanel";
import { DailyWheelCard } from "@/components/DailyWheelModal";
import { StreakChestTrack } from "@/components/StreakChestTrack";
import { StreakVaultCard } from "@/components/StreakVaultClaimModal";
import { AntiPhishingPrompt } from "@/components/AntiPhishingPrompt";
import { KarmaBadge } from "@/components/KarmaBadge";
import { RoundUpToggle } from "@/components/RoundUpToggle";
import { MistakeJarQuickButton } from "@/components/MistakeJarQuickButton";
import { trpc } from "@/lib/trpc";
import { suggestOnboardingActivity } from "@shared/onboarding-journey";

const QUICK_LINKS = [
  { icon: Bot, name: "HOPE AI", href: "/hope-ai", color: "text-teal-400", bg: "bg-teal-500/10" },
  { icon: Brain, name: "AI Brain", href: "/ai-brain", color: "text-emerald-400", bg: "bg-emerald-500/10" },
  { icon: GraduationCap, name: "Sky School", href: "/sky-school", color: "text-blue-400", bg: "bg-blue-500/10" },
  { icon: Gamepad2, name: "Games", href: "/gaming-for-charity", color: "text-yellow-400", bg: "bg-yellow-500/10" },
  { icon: Store, name: "Marketplace", href: "/marketplace", color: "text-pink-400", bg: "bg-pink-500/10" },
  { icon: Radio, name: "Streams", href: "/video", color: "text-red-400", bg: "bg-red-500/10" },
  { icon: Heart, name: "Charity", href: "/charity", color: "text-rose-400", bg: "bg-rose-500/10" },
  { icon: Trophy, name: "Boards", href: "/boards", color: "text-cyan-400", bg: "bg-cyan-500/10" },
  { icon: Rocket, name: "Token store", href: "/token-store", color: "text-orange-400", bg: "bg-orange-500/10" },
];

export default function Dashboard() {
  const { user, loading: isLoading } = useAuth();
  const hud = trpc.engagement.hud.useQuery(undefined, { enabled: Boolean(user) });
  const hopeReady = trpc.dropship.aiCredits.useQuery(undefined, { enabled: Boolean(user) });
  const onboarding = trpc.sprint105.onboardingGet.useQuery();
  const inbox = trpc.growthLoop.notifications.useQuery({ limit: 5 }, { enabled: Boolean(user) });
  const plus = trpc.sprint105.plusStatus.useQuery(undefined, { enabled: Boolean(user) });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0f]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent" />
      </div>
    );
  }

  const interests = onboarding.data?.interests ?? [];
  const nextActivity = suggestOnboardingActivity(interests);

  if (!user) {
    return (
      <div className="min-h-screen overflow-x-hidden bg-[#0a0a0f] px-4 py-8 pb-32 text-white" data-testid="dashboard-guest">
        <div className="mx-auto max-w-xl space-y-4">
          <h1 className="text-3xl font-black">Guest dashboard</h1>
          <p className="text-slate-400">Progress is saved on this device. Sign up to keep it across sessions.</p>
          <div className="rounded-2xl border border-slate-800 p-4">
            <p className="text-sm text-slate-400">Interests</p>
            <p className="mt-1">{interests.length ? interests.join(", ") : "None yet"}</p>
          </div>
          <div className="rounded-2xl border border-slate-800 p-4">
            <p className="text-sm text-slate-400">Next step</p>
            <Link href={nextActivity.href} className="mt-1 inline-flex text-[#00ff9d]">{nextActivity.title}</Link>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/onboarding"><Button>Resume onboarding</Button></Link>
            <Link href="/hope"><Button variant="outline">Ask HOPE</Button></Link>
            <a href={getLoginUrl()} className="inline-flex items-center gap-2 rounded-2xl bg-[#00ff9d] px-4 py-2 text-sm font-bold text-[#07090d]">Sign in to save progress</a>
          </div>
        </div>
      </div>
    );
  }

  const handle = user.username || user.name || `player-${user.id}`;
  const initials = handle.replace(/^@/, "").slice(0, 2).toUpperCase();
  const hopeStatus = hopeReady.data ? `Credits $${hopeReady.data.balanceUsd.toFixed(4)}` : "Metered assistant";

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#0a0a0f] pb-24 text-white">
      <div className="sticky top-14 z-30 border-b border-slate-800/60 bg-[#0a0a0f]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-slate-400 transition-colors hover:text-white" aria-label="Back to home">
              <ChevronRight className="h-5 w-5 rotate-180" />
            </Link>
            <h1 className="text-lg font-bold text-white">{handle}&apos;s Dashboard</h1>
          </div>
          <div className="flex items-center gap-3">
            <Badge className="gap-1.5 border-emerald-500/25 bg-emerald-500/15 text-xs text-emerald-400">
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Signed in
            </Badge>
            <Link href="/notifications" className="text-slate-400 transition-colors hover:text-white" aria-label="Open notifications">
              <Bell className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
        <AntiPhishingPrompt />

        <div className="grid gap-3 md:grid-cols-3" data-testid="dashboard-next-steps">
          <div className="rounded-2xl border border-slate-800/60 p-4">
            <p className="text-xs text-slate-500">Progress</p>
            <p className="mt-1 text-lg font-bold">{onboarding.data?.completed ? "Onboarding complete" : "Onboarding in progress"}</p>
            <Link href="/onboarding" className="text-xs text-cyan-300">Resume journey</Link>
          </div>
          <div className="rounded-2xl border border-slate-800/60 p-4">
            <p className="text-xs text-slate-500">Notifications</p>
            <p className="mt-1 text-lg font-bold">{inbox.data?.unread ?? 0} unread</p>
            <Link href="/notifications" className="text-xs text-cyan-300">Open inbox</Link>
          </div>
          <div className="rounded-2xl border border-slate-800/60 p-4">
            <p className="text-xs text-slate-500">Streak and next step</p>
            <p className="mt-1 text-lg font-bold">{hud.data?.streak ?? 0} day streak</p>
            <Link href={nextActivity.href} className="text-xs text-cyan-300">{nextActivity.title}</Link>
          </div>
        </div>
        {plus.data?.active && (
          <p className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs text-cyan-100">Sky Plus badge · higher HOPE budget active</p>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-800/60 bg-gradient-to-br from-slate-900/80 to-slate-950/80 p-5" data-testid="dashboard-identity">
          <div className="flex flex-wrap items-center gap-4">
            {user.avatar ? (
              <img src={user.avatar} alt="" className="h-16 w-16 rounded-2xl border border-slate-700 object-cover object-top" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#00ff9d]/30 bg-[#00ff9d]/10 font-mono text-lg text-[#00ff9d]">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-xl font-black text-white">{user.name || handle}</h2>
              <p className="font-mono text-sm text-cyan-300">@{handle}</p>
              <p className="mt-1 text-xs text-slate-400">
                {hud.data?.rank?.rank.label ?? "Initiate"} · {hud.data?.xp ?? 0} XP · {hud.data?.streak ?? 0}d streak · {hud.data?.sky444tBalance ?? 0} SKY444T
              </p>
            </div>
            <div className="flex gap-2">
              <Link href="/profile">
                <Button size="sm" variant="outline" className="border-slate-700 text-xs text-slate-300 hover:bg-slate-800">Edit Profile</Button>
              </Link>
              <Link href="/hope">
                <Button size="sm" className="border-0 bg-[#00ff9d] text-xs text-[#07090d]">Ask HOPE</Button>
              </Link>
            </div>
          </div>
        </div>

        <DailyQuestsPanel />
        <DailyWheelCard />
        <StreakVaultCard />
        <StreakChestTrack />
        <KarmaBadge />
        <div className="flex flex-wrap items-center gap-3">
          <RoundUpToggle compact />
          <MistakeJarQuickButton />
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { label: "Learning", value: "Sky School", href: "/sky-school", note: "Published tracks", icon: GraduationCap, color: "text-blue-400", bg: "bg-blue-500/10" },
            { label: "Games", value: "Charity arcade", href: "/gaming-for-charity", note: "Sandbox SKY444T", icon: Gamepad2, color: "text-amber-400", bg: "bg-amber-500/10" },
            { label: "Community", value: "Boards", href: "/boards", note: "Lawful topics", icon: Users, color: "text-emerald-400", bg: "bg-emerald-500/10" },
            { label: "HOPE AI", value: "Ask", href: "/hope-ai", note: hopeStatus, icon: Bot, color: "text-purple-400", bg: "bg-purple-500/10" },
          ].map((card) => (
            <Link key={card.label} href={card.href} className={`relative overflow-hidden rounded-2xl border border-slate-800/60 p-4 ${card.bg}`}>
              <div className="mb-2 flex items-center gap-2">
                <card.icon className={`h-4 w-4 ${card.color}`} />
                <span className="text-xs text-slate-500">{card.label}</span>
              </div>
              <div className={`text-lg font-black ${card.color}`}>{card.value}</div>
              <div className="mt-1 text-xs font-medium text-slate-400">{card.note}</div>
            </Link>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-800/60 bg-slate-900/40 p-5">
          <h2 className="mb-2 font-bold text-white">Digital Assets</h2>
          <p className="text-sm text-slate-400">SKY444T is a $0-value Sepolia testnet / in-app utility credit at $0.44. No cash-out, live quotes, or wallet custody are shown here.</p>
        </div>

        <div>
          <h2 className="mb-3 font-bold text-white">Quick Access</h2>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-9">
            {QUICK_LINKS.map((link) => (
              <Link key={link.name} href={link.href}>
                <div className={`flex flex-col items-center gap-2 rounded-xl border border-slate-800/60 p-3 ${link.bg}`}>
                  <link.icon className={`h-5 w-5 ${link.color}`} />
                  <span className="text-center text-[10px] font-medium leading-tight text-slate-400">{link.name}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
