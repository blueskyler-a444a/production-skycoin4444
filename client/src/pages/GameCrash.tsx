import { useRef, useState } from "react";
import { GameEngineShell, BetControls, FairnessPanel } from "@/components/game-engine/GameEngineShell";
import { PixiCrashGraph } from "@/components/game-engine/PixiCrashGraph";
import { playGameSound } from "@/components/game-engine/gameSound";
import { trpc } from "@/lib/trpc";
import { burstConfetti } from "@/lib/arcadeFx";

export default function GameCrash() {
  return (
    <GameEngineShell eyebrow="CRYPTO ORIGINAL" title="SkyCrash" blurb="Ride the rocket multiplier and cash out before it flies away.">
      {({ token, chips, refresh }) => <CrashPlay token={token} chips={chips} onSettled={refresh} />}
    </GameEngineShell>
  );
}

function CrashPlay({ token, chips, onSettled }: { token: string | null; chips: number; onSettled: () => void }) {
  const play = trpc.guestPlay.play.useMutation();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [wager, setWager] = useState(5);
  const [cashoutAt, setCashoutAt] = useState(2);
  const [result, setResult] = useState<any>(null);
  return (
    <section ref={stageRef} className="rounded-[28px] border border-rose-300/20 p-4" data-testid="guest-game-crash">
      <BetControls wager={wager} onWager={setWager} />
      <label className="mt-3 block text-xs text-white/60">Auto cash-out
        <input type="number" min={1.01} max={100} step={0.01} value={cashoutAt} onChange={(event) => setCashoutAt(Number(event.target.value) || 2)} className="mt-1 h-11 w-28 rounded-md border border-white/10 bg-black/40 px-2" />
      </label>
      <PixiCrashGraph crashPoint={result?.crashPoint} cashoutAt={cashoutAt} />
      <button
        type="button"
        data-testid="play-crash"
        disabled={!token || play.isPending}
        onClick={async () => {
          if (!token) return;
          const next = await play.mutateAsync({ token, game: "crash", wager, cashoutAt, clientSeed: "guest-crash" });
          setResult(next);
          if (next.success) {
            playGameSound(next.won ? "win" : "lose");
            if (next.won) burstConfetti(stageRef.current);
            onSettled();
          }
        }}
        className="mt-3 h-12 w-full rounded-xl bg-amber-300 font-black text-black disabled:opacity-40"
      >
        Launch
      </button>
      {result?.success ? <div className="mt-3"><p className="text-sm">{result.outcome} · payout {result.payout}</p><FairnessPanel result={result} /></div> : null}
      <p className="mt-3 text-center text-xs text-white/40">Balance {chips} demo chips</p>
    </section>
  );
}
