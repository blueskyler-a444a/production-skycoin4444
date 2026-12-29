import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Sky444tTreasuryBanner } from "@/components/Sky444tTreasuryBanner";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import { SKY_PLUS_COPY, courseRequiresSkyPlus } from "@shared/sky-plus";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function SkySchool() {
  const { isAuthenticated } = useAuth();
  const catalog = trpc.skySchoolAcademy.catalog.useQuery();
  const pricing = trpc.economyProfitability.schoolPricing.useQuery();
  const checkout = trpc.economyProfitability.checkoutSchool.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(result.message);
      pricing.refetch();
    },
  });
  const tracks = catalog.data?.tracks ?? [];
  const badges = catalog.data?.badges ?? [];
  const milestones = catalog.data?.milestones ?? [];
  const sandbox = pricing.data?.financialSandboxEnabled ?? false;
  const hud = catalog.data?.hud;
  const rewardsEnabled = catalog.data?.rewardsEnabled ?? false;

  return (
    <div className="cyber-shell page-shell-safe min-h-screen overflow-x-hidden text-white">
      <div className="border-b border-white/10 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.16),_transparent_42%),radial-gradient(circle_at_80%_20%,_rgba(168,85,247,0.16),_transparent_36%)]">
        <div className="container mx-auto px-4 py-8 sm:py-12">
          <p className="font-mono text-xs tracking-[0.28em] text-cyan-300">SKY SCHOOL 2.0 · LIVE</p>
          <h1 className="mt-3 max-w-3xl text-3xl font-black sm:text-4xl md:text-6xl">Bite-size lessons. Quizzes. Certificates.</h1>
          <p className="mt-3 text-sm text-white/70">Five tracks. Real lessons. Mastery badges.</p>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-white/60">
            Study Crypto & Blockchain basics, Trading & Risk, AI & Prompting, Web Dev, DevOps, and Financial literacy,
            plus the original Full-Stack, DevOps & Cloud, AI Integration, Cryptography, and Web3 tracks.
            Progress, quizzes, streaks, XP, and HOPE AI Study Tutor stay grounded in the published lesson text.
          </p>
          <p className="mt-3 max-w-2xl text-xs text-amber-200/80">{SKY444T_TOKEN.disclaimer}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/academy" className="inline-flex rounded-full bg-cyan-400/15 px-4 py-2 text-sm text-cyan-100">Open Learn-to-Earn Academy</Link>
            <Link href="/gaming" className="inline-flex rounded-full border border-white/10 px-4 py-2 text-sm text-white/80">Practice with Trivia Blitz</Link>
          </div>
        </div>
      </div>

      <div className="container mx-auto space-y-8 px-4 py-8">
        <Sky444tTreasuryBanner compact />
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-white/10 p-3 sm:p-4"><p className="text-[10px] text-white/40 sm:text-xs">Streak</p><p className="text-2xl font-black text-amber-300 sm:text-3xl">{hud?.streak ?? 0}</p></div>
          <div className="rounded-2xl border border-white/10 p-3 sm:p-4"><p className="text-[10px] text-white/40 sm:text-xs">XP</p><p className="text-2xl font-black text-cyan-200 sm:text-3xl">{hud?.xp ?? 0}</p></div>
          <div className="rounded-2xl border border-white/10 p-3 sm:p-4"><p className="text-[10px] text-white/40 sm:text-xs">Quiz streak</p><p className="text-2xl font-black text-emerald-300 sm:text-3xl">{hud?.quizStreak ?? 0}</p></div>
        </div>
        <p className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4 text-sm text-white/70">
          Stay in flow: finish a lesson, take the mastery quiz, then jump straight to Next Lesson. Completions award XP, streak progress, and badge popups.
          Quiz SKY444T rewards {rewardsEnabled ? "are on as $0-value testnet credits" : "stay gated while token features are off"}.
        </p>

        <div>
          <h2 className="text-lg font-semibold">Core tracks stay free. Sky School Pro and Certification tiers are optional.</h2>
          <p className="mt-2 text-xs text-white/50">{SKY_PLUS_COPY.freeStaysFree} Paid-course hooks: {courseRequiresSkyPlus("sky-school-pro") ? "Pro and Certification can require Sky Plus." : ""} <Link href="/plus" className="text-cyan-300 underline">Sky Plus</Link></p>
        </div>
        {pricing.isLoading && <p className="text-sm text-white/50">Loading school tiers…</p>}
        {pricing.isError && (
          <div className="rounded-2xl border border-amber-400/30 p-4 text-sm text-amber-200">
            School pricing could not load. Paid checkout stays fail-closed.
            <button type="button" className="ml-3 underline" onClick={() => pricing.refetch()}>Retry</button>
          </div>
        )}
        <div className="grid gap-4 md:grid-cols-3">
          {(pricing.data?.tiers ?? []).map((tier) => (
            <div key={tier.id} className="rounded-3xl border border-white/10 p-5">
              <p className="font-mono text-[10px] tracking-[0.2em] text-cyan-200">{tier.interval.toUpperCase()}</p>
              <h2 className="mt-2 text-xl font-semibold">{tier.label}</h2>
              <p className="mt-2 text-sm text-white/55">{tier.summary}</p>
              <p className="mt-3 font-mono text-sm text-amber-200">{tier.priceCents === 0 ? "Free core access" : `${tier.priceSky444t} SKY444T · $${(tier.priceCents / 100).toFixed(2)} modeled`}</p>
              {tier.id !== "core" && (
                <Button className="mt-3" disabled={!sandbox || !isAuthenticated || checkout.isPending} onClick={() => checkout.mutate({ tierId: tier.id as "pro" | "certification" })}>
                  {sandbox ? "Sandbox checkout" : "Checkout fail-closed"}
                </Button>
              )}
            </div>
          ))}
        </div>
        <p className="text-xs text-white/45">Pro and Certification checkout is Stripe-ready in sandbox when ENABLE_FINANCIAL_FEATURES=true, and stays fail-closed when the flag is false. SKY444T unlocks use the $0.44 in-app utility credit value, with $0 cash-out. Stripe stays in test mode.</p>

        {!isAuthenticated && (
          <p className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4 text-sm text-white/70">
            Browse every lesson now. <Link href="/login" className="text-cyan-300 underline">Sign in</Link> to save progress, take quizzes, and claim certificates.
          </p>
        )}

        {catalog.isLoading && (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((i) => <div key={i} className="h-40 animate-pulse rounded-3xl bg-white/5" />)}
          </div>
        )}
        {catalog.isError && (
          <div className="rounded-2xl border border-amber-400/30 p-4 text-sm text-amber-200">
            Sky School catalog could not load.
            <button type="button" className="ml-3 underline" onClick={() => catalog.refetch()}>Retry</button>
          </div>
        )}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tracks.map((track) => (
            <Link key={track.id} href={`/sky-school/track/${track.id}`} className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-cyan-300/40">
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-white/10 px-2 py-1 font-mono text-[10px] tracking-[0.2em] text-cyan-200">{track.glyph}</span>
                <span className="font-mono text-xs text-white/40">{track.status ?? "Live"} · {track.progress}%</span>
              </div>
              <h2 className="mt-4 text-2xl font-semibold">{track.title}</h2>
              <p className="mt-2 text-sm text-white/55">{track.summary}</p>
              <div className="mt-4 h-2 rounded-full bg-white/10">
                <div className="h-2 rounded-full bg-cyan-400" style={{ width: `${track.progress}%` }} />
              </div>
              <p className="mt-3 text-xs text-white/40">{track.completedLessons}/{track.lessonCount} lessons · {track.mastered ? "Mastery badge earned" : "Mastery quiz available"}</p>
            </Link>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/10 p-5">
            <h2 className="text-lg font-semibold">Mastery badges</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {badges.map((badge) => (
                <div key={badge.id} className={`rounded-2xl border p-3 ${badge.earned ? "border-emerald-400/40 bg-emerald-400/10" : "border-white/10"}`}>
                  <p className="font-medium">{badge.title}</p>
                  <p className="mt-1 text-xs text-white/50">{badge.summary}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 p-5">
            <h2 className="text-lg font-semibold">SKY444T study milestones</h2>
            <p className="mt-1 text-xs text-white/45">Rewards draw from the 1,000,000 SKY444T treasury and have $0 cash value. They pay only when token features are enabled.</p>
            <div className="mt-4 space-y-3">
              {milestones.map((milestone) => (
                <div key={milestone.id} className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 p-3">
                  <div>
                    <p className="font-medium">{milestone.title}</p>
                    <p className="text-xs text-white/50">{milestone.summary}</p>
                  </div>
                  <span className="font-mono text-xs text-amber-200">{milestone.claimed ? "Claimed" : `${milestone.amount} SKY444T`}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {(catalog.data?.certificates ?? []).length > 0 && (
          <div className="rounded-3xl border border-emerald-400/20 p-5">
            <h2 className="text-lg font-semibold">Your certificates</h2>
            <div className="mt-4 space-y-3">
              {(catalog.data?.certificates ?? []).map((cert) => (
                <Link key={cert.verificationHash} href={`/sky-school/certificate/${cert.verificationHash}`} className="block rounded-2xl border border-white/10 p-3 text-sm text-cyan-200">
                  {cert.trackId} · verify {cert.verificationHash.slice(0, 12)}…
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
