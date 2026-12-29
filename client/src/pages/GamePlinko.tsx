import { useRef, useState } from "react";
import { GameEngineShell, BetControls, FairnessPanel } from "@/components/game-engine/GameEngineShell";
import { MatterPlinkoBoard } from "@/components/game-engine/MatterPlinkoBoard";
import { playGameSound } from "@/components/game-engine/gameSound";
import { trpc } from "@/lib/trpc";
import { burstConfetti } from "@/lib/arcadeFx";

export default function GamePlinko() {
  return (
    <GameEngineShell eyebrow="CRYPTO ORIGINAL" title="Neon Plinko" blurb="Drop a ball through the pegs into multiplier buckets.">
      {({ token, chips, refresh }) => <PlinkoPlay token={token} chips={chips} onSettled={refresh} />}
    </GameEngineShell>
  );
}

function PlinkoPlay({ token, chips, onSettled }: { token: string | null; chips: number; onSettled: () => void }) {
  const play = trpc.guestPlay.play.useMutation();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [wager, setWager] = useState(5);
  const [risk, setRisk] = useState("medium");
  const [result, setResult] = useState<any>(null);
  return (
    <section ref={stageRef} className="rounded-[28px] border border-cyan-300/20 p-4" data-testid="guest-game-plinko">
      <BetControls wager={wager} onWager={setWager} />
      <div className="mt-3 flex gap-2">
        {["low", "medium", "high"].map((item) => (
          <button key={item} type="button" onClick={() => setRisk(item)} className={`rounded-full px-3 py-2 text-sm ${risk === item ? "bg-cyan-400/20" : "border border-white/10"}`}>{item}</button>
        ))}
      </div>
      <MatterPlinkoBoard path={result?.bits} bucket={result?.bucket} />
      <button
        type="button"
        data-testid="play-plinko"
        disabled={!token || play.isPending}
        onClick={async () => {
          if (!token) return;
          const next = await play.mutateAsync({ token, game: "plinko", wager, risk, clientSeed: "guest-plinko" });
          setResult(next);
          if (next.success) {
            playGameSound(next.won ? "win" : "lose");
            if (next.won) burstConfetti(stageRef.current);
            onSettled();
          }
        }}
        className="mt-3 h-12 w-full rounded-xl bg-amber-300 font-black text-black disabled:opacity-40"
      >
        Drop ball
      </button>
      {result?.success ? <div className="mt-3"><p className="text-sm">{result.outcome} · payout {result.payout}</p><FairnessPanel result={result} /></div> : null}
      <p className="mt-3 text-center text-xs text-white/40">Balance {chips} demo chips</p>
    </section>
  );
}
