import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { Heart, Timer, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ICEBREAKER_TIP_AMOUNT_SKY444T, SPEED_DATING_DISCLOSURE } from "@shared/sprint80";
import { getLoginUrl } from "@/const";
import { celebrate } from "@/lib/celebrationFx";

export function SpeedDatingRoulette() {
  const { isAuthenticated } = useAuth();
  const state = trpc.speedDating.state.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 1500 });
  const join = trpc.speedDating.join.useMutation({ onSuccess: (result) => { if (!result.success) toast.error(result.message); else state.refetch(); } });
  const leave = trpc.speedDating.leave.useMutation({ onSuccess: () => state.refetch() });
  const chat = trpc.speedDating.chat.useMutation({ onSuccess: (result) => { if (!result.success) toast.error(result.message); else { setDraft(""); state.refetch(); } } });
  const decide = trpc.speedDating.decide.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else if ("matched" in result && result.matched) {
        toast.success("Mutual match — private Messages unlocked");
        celebrate("dating-match");
      }
      else if ("extended" in result && result.extended) toast.success("Round extended +3 minutes");
      state.refetch();
    },
  });
  const tip = trpc.speedDating.icebreakerTip.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(`Icebreaker tip · ${result.split.amount} SKY444T · 85/10/5`);
        celebrate("tip");
      }
      state.refetch();
    },
  });
  const credits = trpc.universalTips.ensureCredits.useMutation();
  const [draft, setDraft] = useState("");
  const [now, setNow] = useState(Date.now());
  const round = state.data && "round" in state.data ? state.data.round : null;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  const remaining = useMemo(() => {
    if (!round?.endsAt) return 0;
    return Math.max(0, new Date(round.endsAt).getTime() - now);
  }, [round?.endsAt, now]);
  const seconds = Math.ceil(remaining / 1000);

  return (
    <section className="rounded-xl border border-[#00ff9d]/25 bg-[#00ff9d]/5 p-4" data-testid="speed-dating-roulette">
      <p className="font-mono text-[10px] tracking-[0.25em] text-[#00ff9d]">SPEED-DATING ROULETTE</p>
      <h2 className="mt-1 text-xl font-black">3-minute live matching</h2>
      <p className="mt-2 text-xs leading-5 text-zinc-400">{SPEED_DATING_DISCLOSURE}</p>

      {!isAuthenticated ? (
        <p className="mt-3 text-sm text-zinc-400">Sign in with PGP to join the 18+ queue. <a className="text-[#00ff9d] underline" href={getLoginUrl()}>Open login</a></p>
      ) : state.data && "gated" in state.data && state.data.gated ? (
        <p className="mt-3 text-sm text-amber-200">{state.data.message}</p>
      ) : round && round.status === "active" ? (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">Paired with user {round.peerId}</p>
            <p className="flex items-center gap-1 font-mono text-[#f59e0b]" data-testid="speed-dating-timer"><Timer className="h-4 w-4" /> {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</p>
          </div>
          <p className="rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-cyan-100">Icebreaker: {round.icebreaker}</p>
          <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-white/10 p-2 text-sm">
            {(round.messages ?? []).length === 0 ? <p className="text-xs text-zinc-500">Say hello. Keep it kind.</p> : round.messages.map((message) => (
              <p key={message.id}><span className="font-mono text-[11px] text-[#00ff9d]">{message.senderId}</span> {message.content}</p>
            ))}
          </div>
          <div className="flex gap-2">
            <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Live round chat" className="border-white/10 bg-white/5" />
            <Button size="sm" disabled={!draft.trim()} onClick={() => chat.mutate({ roundId: round.id, content: draft })}>Send</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => decide.mutate({ roundId: round.id, decision: "match" })}><Heart className="mr-1 h-3.5 w-3.5" /> Match</Button>
            <Button size="sm" variant="outline" onClick={() => decide.mutate({ roundId: round.id, decision: "extend" })}>Extend +3 min</Button>
            <Button size="sm" variant="outline" onClick={() => decide.mutate({ roundId: round.id, decision: "next" })}>Next</Button>
            <Button size="sm" variant="outline" onClick={() => { void credits.mutateAsync().then(() => tip.mutate({ roundId: round.id, amount: ICEBREAKER_TIP_AMOUNT_SKY444T })); }}>
              <Sparkles className="mr-1 h-3.5 w-3.5" /> Icebreaker Tip · {ICEBREAKER_TIP_AMOUNT_SKY444T}
            </Button>
          </div>
          {round.matched && (
            <div className="rounded-lg border border-[#f59e0b]/40 bg-[#f59e0b]/10 p-3 text-sm" data-testid="speed-dating-match-badge">
              Match badge unlocked. <Link href="/messages" className="text-[#00ff9d] underline">Open PGP Messages</Link>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button data-testid="speed-dating-join" onClick={() => join.mutate()} disabled={join.isPending}>Join live queue</Button>
          {state.data && "queued" in state.data && state.data.queued && (
            <>
              <p className="self-center text-sm text-zinc-300">Waiting · {state.data.waiting} in queue</p>
              <Button variant="outline" onClick={() => leave.mutate()}>Leave queue</Button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
