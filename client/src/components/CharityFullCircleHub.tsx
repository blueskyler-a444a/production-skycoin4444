import { useMemo, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CHARITY_FULL_CIRCLE_DISCLAIMER, CHARITY_WHEEL_SLICES } from "@shared/charity-full-circle";
import { COMMUNITY_CAUSES } from "@shared/good-karma";
import { celebrate } from "@/lib/celebrationFx";
import { CommunityPotBar } from "@/components/CommunityPotBar";

export function CharityFullCircleHub() {
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const meter = trpc.charityFullCircle.meter.useQuery(undefined, { refetchInterval: 8000 });
  const quests = trpc.charityFullCircle.quests.useQuery(undefined, { refetchInterval: 8000 });
  const me = trpc.charityFullCircle.me.useQuery(undefined, { enabled: isAuthenticated });
  const raid = trpc.charityFullCircle.raid.useQuery(undefined, { refetchInterval: 8000 });
  const board = trpc.charityFullCircle.leaderboard.useQuery(undefined, { refetchInterval: 10000 });
  const [teamId, setTeamId] = useState("hope-crew");
  const [spinning, setSpinning] = useState(false);

  const refresh = () => {
    void utils.charityFullCircle.invalidate();
  };

  const completeQuest = trpc.charityFullCircle.completeQuest.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Good Deed step recorded");
        celebrate("tip");
        refresh();
      }
    },
  });
  const spin = trpc.charityFullCircle.spinWheel.useMutation({
    onSuccess: (result) => {
      setSpinning(false);
      if (!result.success) toast.error(result.message);
      else {
        toast.success(`${result.slice.label} · Impact multiplier ready`);
        celebrate("wheel");
        refresh();
      }
    },
    onError: () => {
      setSpinning(false);
      toast.error("Sign in to take the free daily spin.");
    },
  });
  const vote = trpc.charityFullCircle.castVote.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Monthly charity pick saved");
        refresh();
      }
    },
  });
  const joinRaid = trpc.charityFullCircle.joinRaid.useMutation({
    onSuccess: () => {
      toast.success("Joined this week's charity raid");
      refresh();
    },
  });
  const freeze = trpc.charityFullCircle.useFreeze.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(result.note);
    },
  });

  const share = async () => {
    const text = `I'm helping fill the SKYCOIN4444 Community Pot. Impact Points are recognition; company gifts are listed at /impact.`;
    try {
      if (navigator.share) await navigator.share({ title: "Community Pot", text, url: `${window.location.origin}/impact` });
      else {
        await navigator.clipboard.writeText(`${text} ${window.location.origin}/impact`);
        toast.success("Share card copied");
      }
    } catch {
      toast.message(text);
    }
  };

  const slices = useMemo(() => CHARITY_WHEEL_SLICES, []);

  return (
    <section className="space-y-4 overflow-x-hidden" data-testid="charity-full-circle-hub">
      <CommunityPotBar compact />
      <p className="text-xs leading-5 text-zinc-400">{CHARITY_FULL_CIRCLE_DISCLAIMER}</p>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-black text-white">Monthly unlock map</h2>
          <p className="mt-1 text-xs text-zinc-400">Community picks choose the cause. Tiers unlock as the pot grows.</p>
          <div className="relative mt-4 h-40 rounded-2xl border border-emerald-400/20 bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.16),_transparent_55%)]">
            {(meter.data?.pot.tiers ?? []).map((tier) => (
              <div
                key={tier.id}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2 py-1 text-[10px] ${tier.unlocked ? "bg-emerald-400 text-black" : "bg-white/10 text-zinc-300"}`}
                style={{ left: `${tier.mapX}%`, top: `${tier.mapY}%` }}
              >
                {tier.label}
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-2">
            {(meter.data?.pot.tiers ?? []).map((tier) => (
              <div key={tier.id}>
                <div className="flex justify-between text-xs">
                  <span>{tier.units} {tier.unit}</span>
                  <span>{tier.unlocked ? "Unlocked" : `${tier.progress}%`}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-white/10">
                  <div className="h-1.5 rounded-full bg-emerald-400" style={{ width: `${tier.progress}%` }} />
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-black text-white">Community charity vote</h2>
          <p className="mt-1 text-xs text-zinc-400">{meter.data?.vote.hook.note}</p>
          {meter.data?.vote.hook.available ? (
            <Link href="/vote" className="mt-2 inline-block text-sm text-cyan-300 underline">Open the vote hub</Link>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {COMMUNITY_CAUSES.map((cause) => (
              <Button
                key={cause.id}
                size="sm"
                variant="outline"
                disabled={!isAuthenticated || vote.isPending}
                onClick={() => vote.mutate({ causeId: cause.id })}
              >
                {cause.name}
              </Button>
            ))}
          </div>
          <p className="mt-3 text-xs text-emerald-200">
            Leading pick: {meter.data?.vote.winner?.name ?? "No votes yet"}
          </p>
        </article>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-2xl border border-white/10 p-4" data-testid="charity-wheel-card">
          <h2 className="text-lg font-black text-white">Charity Wheel</h2>
          <p className="mt-1 text-xs text-zinc-400">Daily free demo spin. No purchase. Awards an Impact Point multiplier for today.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {slices.map((slice) => (
              <span key={slice.id} className="rounded-full border border-white/10 px-2 py-1 text-[11px] text-zinc-300">{slice.label}</span>
            ))}
          </div>
          <Button
            className="mt-3"
            disabled={!isAuthenticated || spinning || spin.isPending || me.data?.wheelSpunToday}
            onClick={() => {
              setSpinning(true);
              spin.mutate();
            }}
          >
            {me.data?.wheelSpunToday ? "Come back tomorrow" : "Free spin"}
          </Button>
        </article>

        <article className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-black text-white">Daily Good Deed chain</h2>
          <ol className="mt-3 space-y-2">
            {(quests.data?.items ?? []).map((quest) => (
              <li key={quest.id} className="rounded-xl border border-white/10 p-3">
                <p className="text-sm font-semibold text-white">{quest.step}. {quest.title}</p>
                <p className="text-xs text-zinc-400">{quest.summary}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Link href={quest.href} className="text-xs text-cyan-300 underline">Open</Link>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!isAuthenticated || quest.complete || quest.locked || completeQuest.isPending}
                    onClick={() => completeQuest.mutate({ questId: quest.id })}
                  >
                    {quest.complete ? "Done" : quest.locked ? "Locked" : "Mark done"}
                  </Button>
                </div>
              </li>
            ))}
          </ol>
        </article>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-black text-white">Giving streak</h2>
          <p className="mt-1 text-sm text-zinc-300">
            {me.data ? `${me.data.streak}-day streak · ${me.data.level.label}` : "Sign in to start a 7-day giving streak."}
          </p>
          <p className="mt-1 text-xs text-zinc-400">A freeze is earned every 3 streak days and covers one missed day.</p>
          <Button className="mt-3" size="sm" variant="outline" disabled={!isAuthenticated} onClick={() => freeze.mutate()}>
            Check streak freeze
          </Button>
          {me.data?.badges?.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {me.data.badges.map((badge) => (
                <span key={badge.id} className="rounded-full border border-amber-300/30 px-2 py-1 text-[11px] text-amber-100">{badge.label}</span>
              ))}
            </div>
          ) : null}
        </article>

        <article className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-black text-white">Charity raid</h2>
          <p className="mt-1 text-xs text-zinc-400">Team up for a weekly raid. Goal: {raid.data?.goal ?? 200} Impact Points.</p>
          <div className="mt-3 flex gap-2">
            <Input value={teamId} onChange={(event) => setTeamId(event.target.value)} className="bg-black/40" aria-label="Raid team name" />
            <Button disabled={!isAuthenticated} onClick={() => joinRaid.mutate({ teamId })}>Join</Button>
          </div>
          <div className="mt-3 space-y-1 text-sm">
            {(raid.data?.teams ?? []).map((team) => (
              <p key={team.teamId}>#{team.rank} {team.teamId} · {team.points} IP · {team.progress}%</p>
            ))}
          </div>
        </article>
      </div>

      <article className="rounded-2xl border border-white/10 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-black text-white">Weekly charity leaderboard</h2>
          <Button size="sm" variant="outline" onClick={() => void share()}>Share card</Button>
        </div>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wider text-zinc-500">Individuals</p>
            {(board.data?.individuals ?? []).map((row) => (
              <p key={row.userId} className="text-sm">#{row.rank} @{row.handle} · {row.points} IP</p>
            ))}
            {(board.data?.individuals ?? []).length === 0 ? <p className="text-sm text-zinc-500">No Impact Points this week yet.</p> : null}
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-zinc-500">Teams</p>
            {(board.data?.teams ?? []).map((row) => (
              <p key={row.teamId} className="text-sm">#{row.rank} {row.teamId} · {row.points} IP</p>
            ))}
          </div>
        </div>
        <p className="mt-3 text-xs">
          <Link href="/impact" className="text-emerald-300 underline">Open the public Impact page</Link>
        </p>
      </article>
    </section>
  );
}
