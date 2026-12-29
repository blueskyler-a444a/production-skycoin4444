import { Link } from "wouter";
import { Bell, Flame, Gift, MessageCircle, Sparkles, Trophy, Users } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";

export function WhileYouWereAwayDigest() {
  const { isAuthenticated } = useAuth();
  const digest = trpc.sprint86.digest.useQuery(undefined, { refetchInterval: 20000 });
  const markSeen = trpc.sprint86.markDigestSeen.useMutation();
  const utils = trpc.useUtils();
  const data = digest.data;
  if (!data?.showDigest) return null;

  return (
    <section className="container relative z-10 mx-auto mb-8 max-w-5xl px-4" data-testid="return-digest">
      <div className="rounded-3xl border border-cyan-400/25 bg-[#07090d]/90 p-4 text-left shadow-xl sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-300">Return loop</p>
            <h2 className="mt-1 text-2xl font-black text-white">{data.headline || "While you were away"}</h2>
            <p className="mt-1 max-w-2xl text-sm text-white/60">{data.summary}</p>
          </div>
          {isAuthenticated ? (
            <Button
              size="sm"
              variant="outline"
              className="border-white/15 text-white"
              onClick={() => {
                markSeen.mutate(undefined, {
                  onSuccess: () => utils.sprint86.digest.invalidate(),
                });
              }}
            >
              Dismiss
            </Button>
          ) : (
            <Link href="/login">
              <Button size="sm" className="bg-[#00ff9d] text-black">Sign in to claim</Button>
            </Link>
          )}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <DigestTile icon={Gift} label="Tips" value={`${data.tips.count} tips · ${data.tips.amount} SKY444T`} href="/activity" />
          <DigestTile icon={Flame} label="Streak" value={`${data.streak.current} days · ${data.streak.comebackMultiplier}x`} href="/gaming" />
          <DigestTile icon={MessageCircle} label="Unread DMs" value={`${data.unreadDms} waiting`} href="/messages" />
          <DigestTile icon={Sparkles} label="Flash Drops" value={data.flashDrops.length ? `${data.flashDrops.length} live` : "None live"} href="/shop" />
          <DigestTile icon={Users} label="Squad" value={data.squad.name ? `${data.squad.name} · #${data.squad.rank ?? "—"}` : "No squad yet"} href="/squads" />
          <DigestTile icon={data.wheel.canSpin ? Trophy : Bell} label="Daily wheel" value={data.wheel.canSpin ? "Free spin ready" : data.guestDemo ? "Preview only" : "Already spun"} href="/gaming" />
        </div>
        {data.flashDrops.length > 0 ? (
          <p className="mt-3 text-xs text-white/45">Live now: {data.flashDrops.map((drop) => drop.title).join(" · ")}</p>
        ) : null}
        <p className="mt-3 text-[11px] text-white/35">{data.disclaimer}</p>
      </div>
    </section>
  );
}

function DigestTile({ icon: Icon, label, value, href }: { icon: typeof Gift; label: string; value: string; href: string }) {
  return (
    <Link href={href} className="rounded-2xl border border-white/10 bg-white/5 p-3 hover:border-cyan-300/40">
      <div className="flex items-center gap-2 text-cyan-200">
        <Icon className="h-4 w-4" />
        <span className="font-mono text-[10px] uppercase tracking-[0.16em]">{label}</span>
      </div>
      <p className="mt-2 text-sm font-semibold text-white">{value}</p>
    </Link>
  );
}
