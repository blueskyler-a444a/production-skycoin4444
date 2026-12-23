import { useMemo, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { CHARITY_CAUSES } from "@shared/ecosystem-impact";

const GLYPHS = ["KEY", "PGP", "RF", "HUD", "OSS", "H2O"];

function shuffle<T>(items: T[]) {
  return [...items].sort(() => Math.random() - 0.5);
}

export default function GameSignalMatch() {
  const deck = useMemo(() => shuffle([...GLYPHS, ...GLYPHS]).map((glyph, i) => ({ id: i, glyph })), []);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [causeId, setCauseId] = useState(CHARITY_CAUSES[0].id);
  const submit = trpc.ecosystemPillars.submitScore.useMutation();
  const done = matched.length === GLYPHS.length;
  const score = Math.max(0, 40 - moves);

  const flip = (id: number) => {
    if (open.length === 2 || open.includes(id) || matched.includes(deck[id].glyph)) return;
    const next = [...open, id];
    setOpen(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = next;
      if (deck[a].glyph === deck[b].glyph) {
        setMatched((prev) => [...prev, deck[a].glyph]);
        setOpen([]);
      } else {
        setTimeout(() => setOpen([]), 600);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#09070d] px-4 py-8 text-white">
      <div className="mx-auto max-w-lg space-y-4">
        <Link href="/gaming" className="text-sm text-cyan-300">Back to gaming</Link>
        <h1 className="text-3xl font-black">Signal Match</h1>
        <p className="text-sm text-white/50">Match privacy glyphs. Score converts to Charity Impact Points. SKY444T is a $0-value Sepolia test token. No real-money wagering or fiat cash-out.</p>
        <select value={causeId} onChange={(e) => setCauseId(e.target.value as typeof causeId)} className="rounded-md border border-white/10 bg-black/40 px-3 py-2">
          {CHARITY_CAUSES.map((cause) => <option key={cause.id} value={cause.id}>{cause.name}</option>)}
        </select>
        <div className="grid grid-cols-4 gap-2">
          {deck.map((card) => {
            const shown = open.includes(card.id) || matched.includes(card.glyph);
            return (
              <button key={card.id} onClick={() => flip(card.id)} className="h-16 rounded-xl border border-white/10 bg-white/5 font-mono transition hover:border-cyan-300/40 active:scale-95">
                {shown ? card.glyph : "?"}
              </button>
            );
          })}
        </div>
        <p className="font-mono text-sm">Moves {moves} · Score {score}</p>
        {done && (
          <Button onClick={() => submit.mutate({ gameId: "signal-match", score, causeId })} disabled={submit.isPending}>
            {submit.isSuccess ? "Impact recorded" : "Submit score"}
          </Button>
        )}
      </div>
    </div>
  );
}
