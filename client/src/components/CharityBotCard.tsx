import { useEffect, useRef } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { celebrate } from "@/lib/celebrationFx";
import { CHARITY_BOT_DISCLAIMER } from "@shared/charity-bot";

function CardFace({ card }: { card: { rank: string; suit: string; hidden?: boolean } }) {
  const red = card.suit === "♥" || card.suit === "♦";
  return (
    <div className={`flex h-14 w-10 items-center justify-center rounded-md border text-sm font-black ${card.hidden ? "border-white/10 bg-slate-800 text-white/40" : red ? "border-rose-300/40 bg-white text-rose-600" : "border-white/20 bg-white text-slate-900"}`}>
      {card.hidden ? "?" : `${card.rank}${card.suit}`}
    </div>
  );
}

export function CharityBotCard({ compact = false }: { compact?: boolean }) {
  const { user } = useAuth();
  const live = trpc.sprint100.live.useQuery(undefined, { refetchInterval: 2500 });
  const vote = trpc.sprint100.vote.useMutation({ onSuccess: () => live.refetch() });
  const cheer = trpc.sprint100.cheer.useMutation({ onSuccess: () => live.refetch() });
  const tip = trpc.sprint100.tipImpact.useMutation({ onSuccess: () => live.refetch() });
  const rootRef = useRef<HTMLDivElement>(null);
  const lastOutcome = useRef<string | null>(null);
  const data = live.data;

  useEffect(() => {
    if (!data?.outcome) return;
    if ((data.outcome === "win" || data.outcome === "blackjack") && lastOutcome.current !== `${data.handId}:${data.outcome}`) {
      celebrate("arcade-win", rootRef.current);
    }
    lastOutcome.current = `${data.handId}:${data.outcome}`;
  }, [data?.handId, data?.outcome]);

  return (
    <section
      ref={rootRef}
      data-testid="charity-bot-card"
      className="overflow-hidden rounded-md border border-amber-300/25 bg-[#10141c]/95 p-3 text-white sm:p-4"
    >
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-white/15 px-2 py-0.5 font-mono text-[10px] text-zinc-300" data-testid="ai-host-badge">community bot</span>
        <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-2 py-0.5 font-mono text-[10px] text-amber-200">LIVE · demo chips</span>
        {data?.posting ? <span className="text-[11px] text-[#00ff9d]">posting…</span> : null}
        <Link href="/live/charity-bot" className="ml-auto text-[11px] text-[#00ff9d]">Open table</Link>
      </div>
      <h2 className="text-base font-bold sm:text-lg">Lucky the Charity Bot</h2>
      <p className="mt-1 text-[11px] leading-relaxed text-white/50">{data?.disclaimer ?? CHARITY_BOT_DISCLAIMER}</p>
      <p className="mt-2 text-sm text-white/80">{data?.commentary ?? "Waiting for the next demo-chip shoe."}</p>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <p className="mb-1 text-[10px] uppercase tracking-wider text-white/40">Lucky · {data?.playerTotal ?? 0}</p>
          <div className="flex flex-wrap gap-1">{(data?.playerCards ?? []).map((card, i) => <CardFace key={`${card.rank}-${i}`} card={card} />)}</div>
        </div>
        <div>
          <p className="mb-1 text-[10px] uppercase tracking-wider text-white/40">Dealer · {data?.dealerTotal ?? "hidden"}</p>
          <div className="flex flex-wrap gap-1">{(data?.dealerCards ?? []).map((card, i) => <CardFace key={`${card.rank}-${i}`} card={card} />)}</div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-white/55">
        <span>Session {data?.sessionWins ?? 0}/{data?.sessionHands ?? 0}</span>
        <span>Impact {data?.totalRaisedPoints ?? 0} pts</span>
        <span>House chips {data?.chips ?? 0}</span>
        <span>Cheers {data?.cheerCount ?? 0}</span>
      </div>

      {data?.vote.open ? (
        <div className="mt-3 rounded-md border border-white/10 p-2">
          <p className="mb-2 text-xs text-white/70">Call the play · {data.vote.hit} hit / {data.vote.stand} stand</p>
          <div className="flex gap-2">
            <Button size="sm" disabled={!user || vote.isPending} onClick={() => vote.mutate({ action: "hit" })}>Hit</Button>
            <Button size="sm" variant="outline" disabled={!user || vote.isPending} onClick={() => vote.mutate({ action: "stand" })}>Stand</Button>
          </div>
          {!user ? <p className="mt-1 text-[11px] text-white/40">Sign in to vote. Guests can still watch.</p> : null}
        </div>
      ) : null}

      {!compact ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => cheer.mutate()}>Cheer</Button>
          <Button size="sm" variant="outline" disabled={!user || tip.isPending} onClick={() => tip.mutate({ points: 1 })}>Tip 1 impact</Button>
        </div>
      ) : null}
    </section>
  );
}
