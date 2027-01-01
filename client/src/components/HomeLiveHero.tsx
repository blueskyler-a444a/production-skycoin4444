import { Link } from "wouter";
import {
  Activity,
  Bot,
  Clapperboard,
  Flame,
  Gamepad2,
  GraduationCap,
  HandHeart,
  ShoppingBag,
  Sparkles,
  Users,
  Vote,
  Zap,
} from "lucide-react";
import { trpc } from "@/lib/trpc";

const PILLS = [
  { href: "/living", label: "Living launch", icon: Sparkles, testId: "pill-living" },
  { href: "/arcade", label: "Arcade", icon: Gamepad2, testId: "pill-arcade" },
  { href: "/play", label: "Quick Play", icon: Gamepad2, testId: "pill-quick-play" },
  { href: "/gaming", label: "Daily Wheel", icon: Zap, testId: "pill-daily-wheel" },
  { href: "/hangouts", label: "Hangouts", icon: Users, testId: "pill-hangouts" },
  { href: "/reels", label: "Reels", icon: Clapperboard, testId: "pill-reels" },
  { href: "/shop", label: "Super Shop", icon: ShoppingBag, testId: "pill-shop" },
  { href: "/school", label: "Sky School", icon: GraduationCap, testId: "pill-school" },
  { href: "/ai", label: "HOPE AI", icon: Bot, testId: "pill-hope" },
  { href: "/charity", label: "Charity", icon: HandHeart, testId: "pill-charity" },
  { href: "/vote", label: "Community Vote", icon: Vote, testId: "pill-vote" },
  { href: "/boards/litty", label: "Litty Lounge (21+)", icon: Flame, testId: "pill-litty" },
] as const;

function SourceChip({ source }: { source: "live" | "sandbox" }) {
  return (
    <span
      className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider ${
        source === "live" ? "bg-cyan-400/15 text-cyan-200" : "bg-amber-400/15 text-amber-200"
      }`}
    >
      {source === "live" ? "Live" : "Sandbox"}
    </span>
  );
}

export function HomeLiveHero() {
  const pulse = trpc.platform.homePulse.useQuery(undefined, { refetchInterval: 8000 });
  const data = pulse.data;
  const loading = pulse.isLoading;
  const failed = pulse.isError;

  return (
    <section className="mx-auto mb-6 w-full max-w-5xl text-left" data-testid="home-live-hero">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-200/80">Live ecosystem</p>
        <p className="text-[11px] text-slate-500">Real counts only · sandbox figures labeled</p>
      </div>

      {failed && (
        <p className="mb-3 text-sm text-amber-200">
          Live stats could not load.
          <button type="button" className="ml-2 underline" onClick={() => { void pulse.refetch(); }}>
            Retry
          </button>
        </p>
      )}

      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <article className="rounded-2xl border border-white/10 bg-black/40 p-3 sm:p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <Activity className="h-4 w-4 text-cyan-300" />
            <SourceChip source="live" />
          </div>
          <p className="font-mono text-2xl font-bold text-white sm:text-3xl">
            {loading ? "…" : failed ? "—" : (data?.onlineUsers.value ?? 0).toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] uppercase tracking-wider text-slate-400">Online now</p>
        </article>
        <article className="rounded-2xl border border-white/10 bg-black/40 p-3 sm:p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <Zap className="h-4 w-4 text-amber-300" />
            <SourceChip source="sandbox" />
          </div>
          <p className="font-mono text-2xl font-bold text-white sm:text-3xl">
            {loading ? "…" : failed ? "—" : (data?.tipsToday.amountSky444t ?? 0).toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] uppercase tracking-wider text-slate-400">
            Tips today · {loading || failed ? "—" : data?.tipsToday.count ?? 0} recorded
          </p>
        </article>
        <article className="rounded-2xl border border-white/10 bg-black/40 p-3 sm:p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <HandHeart className="h-4 w-4 text-rose-300" />
            <SourceChip source="sandbox" />
          </div>
          <p className="font-mono text-2xl font-bold text-white sm:text-3xl">
            {loading ? "…" : failed ? "—" : (data?.charityPot.mistakeJarSky444t ?? 0).toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] uppercase tracking-wider text-slate-400">
            Charity pot · {loading || failed ? "—" : data?.charityPot.impactPoints ?? 0} impact pts
          </p>
        </article>
        <article className="rounded-2xl border border-white/10 bg-black/40 p-3 sm:p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <Users className="h-4 w-4 text-[#00ff9d]" />
            <SourceChip source="sandbox" />
          </div>
          <p className="font-mono text-2xl font-bold text-white sm:text-3xl">
            {loading ? "…" : failed ? "—" : (data?.recentWins.length ?? 0).toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] uppercase tracking-wider text-slate-400">Recent highlights</p>
        </article>
      </div>

      <div className="mt-3 rounded-2xl border border-white/10 bg-black/30 p-3" data-testid="home-recent-wins">
        {loading ? (
          <p className="text-xs text-slate-500">Loading recorded highlights…</p>
        ) : failed ? (
          <p className="text-xs text-slate-500">Recent highlights unavailable.</p>
        ) : (data?.recentWins.length ?? 0) === 0 ? (
          <p className="text-xs text-slate-400">No recent highlights recorded yet. Learn, create, or join the community to write the first one.</p>
        ) : (
          <ul className="space-y-1.5">
            {data?.recentWins.map((win) => (
              <li key={win.id}>
                <Link href={win.href} className="flex items-start justify-between gap-3 rounded-lg px-1 py-1 hover:bg-white/5">
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-white">{win.label}</span>
                    <span className="block truncate text-xs text-slate-400">{win.detail}</span>
                  </span>
                  <SourceChip source={win.source} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2" data-testid="home-quick-pills">
        {PILLS.map((pill, index) => (
          <Link
            key={pill.href + pill.label}
            href={pill.href}
            data-testid={pill.testId}
            className={
              index === 0
                ? "inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-amber-300 min-h-[44px] px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-200"
                : "inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 min-h-[44px] px-3 py-2 text-xs font-semibold text-white hover:border-cyan-400/50 hover:bg-cyan-400/10"
            }
          >
            <pill.icon className={index === 0 ? "h-3.5 w-3.5 text-slate-950" : "h-3.5 w-3.5 text-cyan-300"} />
            {pill.label}
          </Link>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-slate-500">
        Guests can open every pill. Sign-in is only required where the destination already asks for it.
      </p>
    </section>
  );
}
