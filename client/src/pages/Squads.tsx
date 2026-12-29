import { useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import { Crown, Shield, Users } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { SPRINT82_DISCLAIMER, SQUAD_MEMBER_CAP } from "@shared/sprint82";
import { GuestBrowseCta } from "@/components/GuestBrowseCta";

export default function Squads() {
  const { user } = useAuth();
  const search = useSearch();
  const inviteFromUrl = useMemo(() => new URLSearchParams(search).get("join") ?? "", [search]);
  const board = trpc.squads.leaderboard.useQuery(undefined, { refetchInterval: 8000 });
  const mine = trpc.squads.me.useQuery(undefined, { enabled: Boolean(user) });
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [tag, setTag] = useState("4444");
  const [motto, setMotto] = useState("Charity turf, weekly.");
  const [colorAccent, setColorAccent] = useState("#00ff9d");
  const [inviteCode, setInviteCode] = useState(inviteFromUrl);

  const refresh = async () => {
    await Promise.all([utils.squads.leaderboard.invalidate(), utils.squads.me.invalidate(), utils.squads.list.invalidate()]);
  };

  const create = trpc.squads.create.useMutation({
    onSuccess: async (result) => {
      if (!result.success) return toast.error(result.message);
      toast.success(`Squad [${result.squad.tag}] is live.`);
      await refresh();
    },
    onError: (error) => toast.error(error.message),
  });
  const join = trpc.squads.join.useMutation({
    onSuccess: async (result) => {
      if (!result.success) return toast.error(result.message);
      toast.success(`Joined [${result.squad.tag}].`);
      await refresh();
    },
    onError: (error) => toast.error(error.message),
  });
  const leave = trpc.squads.leave.useMutation({
    onSuccess: async (result) => {
      if (!result.success) return toast.error(result.message);
      toast.success("Left squad.");
      await refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const requireAuth = () => {
    if (!user) {
      window.location.href = getLoginUrl();
      return false;
    }
    return true;
  };

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden pb-28 text-white">
      <section aria-label="Squads and weekly charity turf wars" className="container mx-auto max-w-5xl space-y-6 px-4 py-8">
        <header>
          <p className="font-mono text-xs tracking-[0.25em] text-cyan-300">WEEKLY TURF WAR · 5-PERSON CREWS</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">Squads & Charity Turf Wars</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/60">
            Form a 5-person squad, share an invite link, and stack weekly Turf War Score from tips, game rounds, Sky School lessons, and charity contributions.
          </p>
          <p className="mt-2 text-xs text-zinc-500">{SPRINT82_DISCLAIMER}</p>
        </header>
        {!user ? <GuestBrowseCta surface="Squads" /> : null}

        {mine.data?.squad ? (
          <div className="rounded-2xl border p-4" style={{ borderColor: `${mine.data.squad.colorAccent}66`, background: `${mine.data.squad.colorAccent}14` }}>
            <div className="flex flex-wrap items-center gap-2">
              <Shield className="h-5 w-5" style={{ color: mine.data.squad.colorAccent }} />
              <h2 className="text-xl font-bold">[{mine.data.squad.tag}] {mine.data.squad.name}</h2>
              {mine.data.squad.crown ? <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/20 px-2 py-0.5 text-xs text-amber-100"><Crown className="h-3.5 w-3.5" /> Squad Crown · 1.25x Charity XP</span> : null}
            </div>
            <p className="mt-2 text-sm text-white/70">{mine.data.squad.motto}</p>
            <p className="mt-2 font-mono text-sm">Week score {mine.data.squad.score} · {mine.data.squad.memberCount}/{SQUAD_MEMBER_CAP} members</p>
            <p className="mt-2 break-all text-xs text-cyan-200">Invite: {typeof window !== "undefined" ? `${window.location.origin}${mine.data.squad.invitePath}` : mine.data.squad.invitePath}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {mine.data.squad.members.map((member) => (
                <span key={member.userId} className="rounded-full border border-white/10 px-2 py-1 text-xs">{member.handle} · {member.role}</span>
              ))}
            </div>
            <button type="button" className="mt-4 h-11 rounded-xl border border-white/15 px-4 text-sm" onClick={() => leave.mutate()}>Leave squad</button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <form
              className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (!requireAuth()) return;
                create.mutate({ name, tag, motto, colorAccent });
              }}
            >
              <h2 className="font-bold">Create a squad</h2>
              <input aria-label="Squad name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Squad name" className="h-11 w-full rounded-xl border border-white/10 bg-black/40 px-3 text-sm" />
              <input aria-label="Squad tag" value={tag} onChange={(event) => setTag(event.target.value.toUpperCase().slice(0, 4))} placeholder="4444" className="h-11 w-full rounded-xl border border-white/10 bg-black/40 px-3 font-mono text-sm" />
              <input aria-label="Squad motto" value={motto} onChange={(event) => setMotto(event.target.value)} placeholder="Motto" className="h-11 w-full rounded-xl border border-white/10 bg-black/40 px-3 text-sm" />
              <label className="flex items-center gap-2 text-xs text-zinc-400">Accent <input aria-label="Squad color accent" type="color" value={colorAccent} onChange={(event) => setColorAccent(event.target.value)} /></label>
              <button type="submit" className="h-11 w-full rounded-xl bg-cyan-400 font-semibold text-slate-950">Create squad</button>
            </form>
            <form
              className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (!requireAuth()) return;
                join.mutate({ inviteCode });
              }}
            >
              <h2 className="font-bold">Join with invite</h2>
              <input aria-label="Squad invite code" value={inviteCode} onChange={(event) => setInviteCode(event.target.value.toUpperCase())} placeholder="Invite code" className="h-11 w-full rounded-xl border border-white/10 bg-black/40 px-3 font-mono text-sm" />
              <button type="submit" className="h-11 w-full rounded-xl border border-cyan-300/40 font-semibold text-cyan-100">Join squad</button>
            </form>
          </div>
        )}

        <section aria-label="Live turf war leaderboard" className="space-y-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-amber-300" />
            <h2 className="text-lg font-bold">Live /squads leaderboard</h2>
          </div>
          {(board.data?.entries ?? []).length === 0 ? (
            <p className="rounded-2xl border border-white/10 p-4 text-sm text-zinc-400">No squads yet. Create the first crew and start the weekly turf war.</p>
          ) : board.data?.entries.map((entry) => (
            <div key={entry.squadId} className="flex items-center gap-3 rounded-2xl border border-white/10 p-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl font-mono text-sm" style={{ background: `${entry.colorAccent}22`, color: entry.colorAccent }}>
                {entry.crown ? <Crown className="h-4 w-4 text-amber-300" /> : entry.rank}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">[{entry.tag}] {entry.name}</p>
                <p className="truncate text-xs text-zinc-400">{entry.motto} · {entry.memberCount}/5</p>
              </div>
              <div className="text-right">
                <p className="font-mono text-sm text-amber-200">{entry.score}</p>
                {entry.crown ? <p className="text-[10px] uppercase tracking-wider text-amber-300">Crown</p> : null}
              </div>
              {!mine.data?.squad ? (
                <button type="button" className="h-10 rounded-lg border border-white/10 px-3 text-xs" onClick={() => { if (!requireAuth()) return; join.mutate({ squadId: entry.squadId }); }}>Join</button>
              ) : null}
            </div>
          ))}
        </section>
        <p className="text-xs text-zinc-500">Top squads each UTC week unlock a glowing Squad Crown and a 1.25x Charity XP team multiplier. <Link href="/impact-map" className="text-cyan-300 underline">See signed impact receipts</Link>.</p>
      </section>
    </div>
  );
}
