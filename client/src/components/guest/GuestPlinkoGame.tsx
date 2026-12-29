import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { burstConfetti, playArcadeTone } from "@/lib/arcadeFx";
import { readMutePreference } from "@/lib/guestPlay";
import { PLINKO_RISKS, PLINKO_ROW_OPTIONS, plinkoBuckets, type PlinkoRisk, type PlinkoRows } from "@shared/sprint81-fair";
import { GuestPlayChrome, GuestSignInPrompt } from "@/components/guest/GuestPlayChrome";
import { useGuestPlay } from "@/hooks/useGuestPlay";

type DropResult = {
  bits: Array<0 | 1>;
  bucket: number;
  multiplier: number;
  rows: number;
  payout: number;
  won: boolean;
  serverSeed: string;
  serverSeedHash: string;
  clientSeed: string;
  nonce: number;
};

function pegPoint(row: number, rows: number, xBias: number, width: number, height: number) {
  const top = 18;
  const bottom = height - 36;
  const y = top + ((row + 1) / (rows + 1)) * (bottom - top);
  const spread = 18 + row * 10;
  const x = width / 2 + xBias * spread;
  return { x, y };
}

export function GuestPlinkoGame({ embedded = false, skinTitle }: { embedded?: boolean; skinTitle?: string }) {
  const guest = useGuestPlay();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const play = trpc.guestPlay.play.useMutation();
  const history = trpc.guestPlay.history.useQuery(
    { token: guest.token ?? "pending-guest-play-token-xx" },
    { enabled: Boolean(guest.token) },
  );
  const [wager, setWager] = useState(5);
  const [risk, setRisk] = useState<PlinkoRisk>("medium");
  const [rows, setRows] = useState<PlinkoRows>(12);
  const [dropping, setDropping] = useState(false);
  const [result, setResult] = useState<DropResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prompt, setPrompt] = useState(false);
  const chips = guest.session?.chips ?? 0;
  const buckets = plinkoBuckets(risk, rows);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#071018";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let row = 0; row < rows; row += 1) {
      for (let peg = 0; peg < row + 3; peg += 1) {
        const bias = peg - (row + 2) / 2;
        const point = pegPoint(row, rows, bias, canvas.width, canvas.height);
        ctx.fillStyle = "rgba(103,232,249,0.85)";
        ctx.beginPath();
        ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, [rows, result]);

  const animateDrop = (bits: Array<0 | 1>) => new Promise<void>((resolve) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      resolve();
      return;
    }
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      resolve();
      return;
    }
    let row = 0;
    let bias = 0;
    const step = () => {
      ctx.fillStyle = "#071018";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (let r = 0; r < rows; r += 1) {
        for (let peg = 0; peg < r + 3; peg += 1) {
          const point = pegPoint(r, rows, peg - (r + 2) / 2, canvas.width, canvas.height);
          ctx.fillStyle = "rgba(103,232,249,0.85)";
          ctx.beginPath();
          ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const point = pegPoint(Math.min(row, rows - 1), rows, bias, canvas.width, canvas.height);
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(point.x, point.y - 8, 7, 0, Math.PI * 2);
      ctx.fill();
      if (row >= bits.length) {
        resolve();
        return;
      }
      bias += bits[row] === 1 ? 0.5 : -0.5;
      row += 1;
      window.setTimeout(step, 90);
    };
    step();
  });

  const drop = async () => {
    if (!guest.token || dropping) return;
    setError(null);
    setDropping(true);
    setResult(null);
    let next;
    try {
      next = await play.mutateAsync({
        token: guest.token,
        game: "plinko",
        wager,
        risk,
        rows,
        clientSeed: "guest-plinko",
      });
    } catch (error) {
      const { friendlyGuestPlayError } = await import("@/lib/guestPlayError");
      setError(friendlyGuestPlayError(error, "That drop could not settle. Try again."));
      setDropping(false);
      return;
    }
    if (!next.success) {
      setError(next.message);
      setDropping(false);
      return;
    }
    const bits = "bits" in next && Array.isArray(next.bits) ? next.bits as Array<0 | 1> : [];
    await animateDrop(bits);
    setResult({
      bits,
      bucket: "bucket" in next ? Number(next.bucket) : 0,
      multiplier: "multiplier" in next ? Number(next.multiplier) : 0,
      rows: "rows" in next ? Number(next.rows) : rows,
      payout: next.payout,
      won: next.won,
      serverSeed: next.serverSeed,
      serverSeedHash: next.serverSeedHash,
      clientSeed: next.clientSeed,
      nonce: next.nonce,
    });
    playArcadeTone(next.payout > wager ? "win" : "lose", !readMutePreference());
    if (next.payout > wager) burstConfetti(canvasRef.current);
    if (next.promptSignIn) setPrompt(true);
    guest.refresh();
    void history.refetch();
    setDropping(false);
  };

  const plinkoHistory = (history.data ?? []).filter((round) => round.game === "plinko").slice(0, 8);

  const stage = (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-black/30 p-4 pb-28 sm:p-5" data-testid="guest-game-plinko">
      <div className="mb-4 grid grid-cols-5 gap-2">
        {[1, 5, 10, 25, 50].map((chip) => (
          <button key={chip} type="button" disabled={dropping} onClick={() => setWager(chip)} className={`h-11 rounded-full text-sm ${wager === chip ? "bg-amber-300 text-black" : "border border-white/10"}`}>{chip}</button>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {PLINKO_RISKS.map((item) => (
          <button key={item} type="button" data-testid={`plinko-risk-${item}`} disabled={dropping} onClick={() => setRisk(item)} className={`rounded-full px-3 py-2 text-sm ${risk === item ? "bg-cyan-400/20 text-cyan-100" : "border border-white/10"}`}>{item}</button>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {PLINKO_ROW_OPTIONS.map((item) => (
          <button key={item} type="button" data-testid={`plinko-rows-${item}`} disabled={dropping} onClick={() => setRows(item)} className={`rounded-full px-3 py-2 text-sm ${rows === item ? "bg-amber-300 text-black" : "border border-white/10"}`}>{item} rows</button>
        ))}
      </div>
      <canvas ref={canvasRef} width={640} height={280} className="mb-3 h-64 w-full rounded-2xl border border-white/10 bg-black/50" data-testid="plinko-board" />
      <div className="mb-3 grid gap-1" style={{ gridTemplateColumns: `repeat(${buckets.length}, minmax(0, 1fr))` }} data-testid="plinko-buckets">
        {buckets.map((multiplier, index) => (
          <div key={`${multiplier}-${index}`} className={`rounded-md px-0.5 py-2 text-center font-mono text-[10px] ${result?.bucket === index ? "bg-amber-400 text-black" : "bg-white/5 text-amber-100"}`}>
            {multiplier}x
          </div>
        ))}
      </div>
      <button type="button" data-testid="play-plinko" disabled={!guest.token || dropping || play.isPending} onClick={() => void drop()} className="h-12 w-full rounded-xl bg-amber-300 font-black text-black disabled:opacity-40">
        {dropping ? "Dropping…" : "Drop ball"}
      </button>
      {error ? <p className="mt-3 text-sm text-amber-200">{error}</p> : null}
      {play.isError ? <p className="mt-3 text-sm text-amber-200">That drop could not settle. Try again.</p> : null}
      {result ? (
        <div className="mt-4 rounded-2xl border border-white/10 p-4 text-sm" data-testid="plinko-result">
          <p className="font-semibold">Bucket {result.bucket + 1} · {result.multiplier}x · payout {result.payout}</p>
          <p className="mt-2 break-all font-mono text-[11px] text-white/45">Hash {result.serverSeedHash}</p>
          <Link href={`/fair?serverSeed=${encodeURIComponent(result.serverSeed)}&serverSeedHash=${encodeURIComponent(result.serverSeedHash)}&clientSeed=${encodeURIComponent(result.clientSeed)}&nonce=${result.nonce}`} className="mt-2 inline-block text-cyan-200 underline">Verify this round</Link>
        </div>
      ) : (
        <p className="mt-3 text-xs text-white/40">The ball drops through the pegs into a multiplier slot. Demo chips have zero cash value.</p>
      )}
      <div className="mt-4" data-testid="plinko-history">
        <p className="text-xs uppercase tracking-wider text-white/40">Recent drops</p>
        {plinkoHistory.length === 0 ? <p className="mt-2 text-xs text-white/40">No Plinko drops yet.</p> : null}
        <div className="mt-2 flex flex-wrap gap-2">
          {plinkoHistory.map((round) => (
            <span key={round.id} className="rounded-full bg-white/5 px-2 py-1 font-mono text-xs text-amber-100">{round.outcome.replace("plinko:", "")}</span>
          ))}
        </div>
      </div>
    </section>
  );

  if (embedded) return stage;

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="container mx-auto max-w-3xl space-y-4 px-4 py-6 pb-28">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.28em] text-amber-300">GUEST ARCADE</p>
            <h1 className="mt-1 text-3xl font-black">{skinTitle ?? "Neon Plinko"}</h1>
            <p className="mt-2 text-sm text-white/55">Drop a ball through the pegs into multiplier slots. Real-money wagering is disabled. Demo chips have zero cash value.</p>
          </div>
          <Link href="/arcade" className="rounded-full border border-white/10 px-3 py-1.5 text-sm">Arcade</Link>
        </div>
        {guest.start.isPending && !guest.session ? <p className="text-sm text-white/45">Opening guest play…</p> : null}
        <GuestPlayChrome compact chips={chips} handle={guest.session?.handle ?? "Guest"} streak={guest.session?.streak ?? 0} token={guest.token} onLimitsSaved={() => guest.refresh()} />
        {stage}
        <GuestPlayChrome chips={chips} handle={guest.session?.handle ?? "Guest"} streak={guest.session?.streak ?? 0} token={guest.token} onLimitsSaved={() => guest.refresh()} />
        <GuestSignInPrompt show={prompt} onClose={() => setPrompt(false)} />
      </div>
    </div>
  );
}
