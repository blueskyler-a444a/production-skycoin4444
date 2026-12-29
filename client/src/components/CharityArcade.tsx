import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import { PLINKO_RISKS, PLINKO_ROW_OPTIONS, crashMultiplierAt, plinkoBuckets, type PlinkoRisk, type PlinkoRows } from "@shared/sprint81-fair";
import { GuestCrashGame } from "@/components/guest/GuestCrashGame";
import { GuestPlinkoGame } from "@/components/guest/GuestPlinkoGame";
import { voiceActionBus } from "@/lib/voiceActionBus";
import { ViralShareCard } from "@/components/ViralShareCard";
import { burstConfetti, playArcadeTone } from "@/lib/arcadeFx";
import { celebrate } from "@/lib/celebrationFx";
import { Link } from "wouter";
import { GameImpactResult } from "@/components/GameImpactResult";

type ArcadeTab = "crash" | "plinko" | "coinflip" | "trivia";

export function CharityArcade() {
  const { isAuthenticated } = useAuth();
  const [tab, setTab] = useState<ArcadeTab>("crash");
  const [wager, setWager] = useState(5);
  const state = trpc.charityArcade.state.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 8000 });
  const sandbox = state.data?.financialSandboxEnabled ?? false;

  return (
    <section className="rounded-3xl border border-amber-300/20 bg-[radial-gradient(circle_at_top,_rgba(251,191,36,0.12),_transparent_42%)] p-4 pb-24 sm:p-5 sm:pb-8" data-testid="charity-arcade">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.28em] text-amber-300">CRYPTO CHARITY ARCADE</p>
          <h2 className="mt-1 text-2xl font-black">SkyCrash · Neon Plinko · 4444 Coinflip · Trivia Blitz</h2>
          <p className="mt-1 max-w-2xl text-xs text-white/55">{SKY444T_TOKEN.disclaimer} 10% of every round pool feeds charity impact. No fiat cash-out.</p>
        </div>
        <p className="font-mono text-xs text-amber-200">Balance {state.data?.balance ?? 0} SKY444T</p>
      </div>
      {!sandbox && (
        <p className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100">
          Arcade wagers stay fail-closed while ENABLE_FINANCIAL_FEATURES is false. Trivia Blitz and Sky School still award study-style sandbox credits.
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/game/blackjack" className="rounded-full bg-emerald-400/15 px-3 py-1.5 text-sm text-emerald-100">Featured Blackjack</Link>
        <Link href="/game/crash" className="rounded-full border border-white/10 px-3 py-1.5 text-sm">Guest SkyCrash</Link>
        <Link href="/game/plinko" className="rounded-full border border-white/10 px-3 py-1.5 text-sm">Guest Plinko</Link>
        <Link href="/game/coinflip" className="rounded-full border border-white/10 px-3 py-1.5 text-sm">Guest Coin Flip</Link>
        <Link href="/game/dice" className="rounded-full border border-white/10 px-3 py-1.5 text-sm">Guest Dice</Link>
      </div>
      {!isAuthenticated && (
        <p className="mt-2 text-xs text-white/50">Guests can play every table above with demo chips. SKY444T arcade rounds stay behind PGP sign-in.</p>
      )}
      <div className="mt-4 flex flex-wrap gap-2" data-testid="charity-arcade-controls">
        {([
          ["crash", "SkyCrash"],
          ["plinko", "Neon Plinko"],
          ["coinflip", "PvP Coinflip"],
          ["trivia", "Trivia Blitz"],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            data-hawking-target={`arcade-${id}`}
            onClick={() => setTab(id)}
            className={`rounded-full px-3 py-1.5 text-sm ${tab === id ? "bg-amber-400/20 text-amber-100" : "border border-white/10 text-white/70"}`}
          >
            {label}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-xs text-white/60">
          Wager
          <Input type="number" min={1} max={500} value={wager} onChange={(event) => setWager(Number(event.target.value) || 1)} className="h-8 w-20 border-white/10 bg-white/5" />
        </label>
      </div>
      <div className="mt-4">
        {tab === "crash" && (isAuthenticated && sandbox ? <SkyCrashPanel wager={wager} enabled /> : <GuestCrashGame embedded />)}
        {tab === "plinko" && (isAuthenticated && sandbox ? <PlinkoPanel wager={wager} enabled /> : <GuestPlinkoGame embedded />)}
        {tab === "coinflip" && <CoinflipPanel wager={wager} enabled={isAuthenticated && sandbox} />}
        {tab === "trivia" && <TriviaPanel enabled={isAuthenticated} />}
      </div>
    </section>
  );
}

function SkyCrashPanel({ wager, enabled }: { wager: number; enabled: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [autoCashout, setAutoCashout] = useState("2.00");
  const [roundId, setRoundId] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [multiplier, setMultiplier] = useState(1);
  const [result, setResult] = useState<any>(null);
  const start = trpc.charityArcade.startCrash.useMutation();
  const cashOut = trpc.charityArcade.cashOutCrash.useMutation();
  const poll = trpc.charityArcade.crashState.useQuery({ roundId: roundId ?? "" }, { enabled: Boolean(roundId), refetchInterval: 200 });

  useEffect(() => {
    if (!startedAt || result) return;
    const tick = window.setInterval(() => setMultiplier(crashMultiplierAt(Date.now() - startedAt)), 50);
    return () => window.clearInterval(tick);
  }, [startedAt, result]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#00ff9d";
    ctx.lineWidth = 3;
    ctx.beginPath();
    const points = 40;
    for (let i = 0; i <= points; i += 1) {
      const m = 1 + ((multiplier - 1) * i) / points;
      const x = (i / points) * canvas.width;
      const y = canvas.height - Math.min(canvas.height - 8, (m - 1) * 28);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#f59e0b";
    ctx.font = "bold 28px monospace";
    ctx.fillText(`${multiplier.toFixed(2)}x`, 16, 36);
  }, [multiplier]);

  useEffect(() => {
    if (!poll.data || !("status" in poll.data)) return;
    if (poll.data.status !== "live" && roundId) {
      setResult(poll.data);
      setRoundId(null);
      setStartedAt(null);
    }
  }, [poll.data, roundId]);

  const launch = async () => {
    const created = await start.mutateAsync({ wager, autoCashout: Number(autoCashout) || undefined, clientSeed: "sky-crash" });
    if (!created.success) {
      toast.error(created.message);
      return;
    }
    if ("crashed" in created) {
      setResult(created);
      playArcadeTone(created.crashed ? "lose" : "win", true);
      if (!created.crashed) celebrate("arcade-win");
      return;
    }
    setResult(null);
    setRoundId(created.roundId);
    setStartedAt(created.startedAt);
    setMultiplier(1);
  };

  const cash = async () => {
    if (!roundId) return;
    const settled = await cashOut.mutateAsync({ roundId });
    if (!settled.success) {
      toast.error(settled.message);
      return;
    }
    setResult(settled);
    setRoundId(null);
    setStartedAt(null);
    playArcadeTone(settled.crashed ? "lose" : "win", true);
    if (!settled.crashed) {
      burstConfetti(canvasRef.current);
      celebrate("arcade-win", canvasRef.current);
    }
  };

  useEffect(() => {
    const offAction = voiceActionBus.on("gaming:action", ({ action }) => {
      if (action === "cash-out") void cash();
    });
    const offPlay = voiceActionBus.on("gaming:play", ({ kind }) => {
      if (kind === "play") void launch();
    });
    const onKey = (event: KeyboardEvent) => {
      if (event.code === "Space" && roundId) {
        event.preventDefault();
        void cash();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      offAction();
      offPlay();
      window.removeEventListener("keydown", onKey);
    };
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
      <canvas ref={canvasRef} width={640} height={220} className="h-48 w-full max-w-full rounded-2xl border border-white/10 bg-black/50" data-testid="skycrash-canvas" />
      <div className="space-y-2 pb-32 md:pb-0">
        <Input value={autoCashout} onChange={(event) => setAutoCashout(event.target.value)} placeholder="Auto cash-out" className="border-white/10 bg-white/5" />
        <Button className="w-full" data-hawking-target="crash-launch" disabled={!enabled || start.isPending || Boolean(roundId)} onClick={() => void launch()}>Launch rocket</Button>
        <Button className="w-full bg-amber-400 text-black hover:bg-amber-300" data-hawking-target="crash-cashout" disabled={!roundId} onClick={() => void cash()}>CASH OUT</Button>
        <p className="text-xs text-white/45">Spacebar or say “cash out”. Hawking scan can select CASH OUT.</p>
        {result && (
          <div className="rounded-xl border border-white/10 p-3 text-xs">
            <p>{result.crashed ? `Crashed at ${Number(result.crashPoint).toFixed(2)}x` : `Cashed ${Number(result.cashoutAt ?? 0).toFixed(2)}x · +${result.payout}`}</p>
            <GameImpactResult won={!result.crashed && Number(result.payout) > 0} winRef={`skycrash:${result.nonce ?? result.serverSeedHash}`} />
            <p className="mt-1 break-all text-white/45">hash {result.serverSeedHash}</p>
            {result.serverSeed && <p className="break-all text-white/45">seed {result.serverSeed}</p>}
            {!result.crashed && result.cashoutAt >= 2 && (
              <div className="mt-2">
                <ViralShareCard kind="crash-win" headline={`I just hit ${Number(result.cashoutAt).toFixed(1)}x on SkyCrash & funded ${result.charity} SKY444T to charity!`} multiplier={result.cashoutAt} charity={result.charity} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function PlinkoPanel({ wager, enabled }: { wager: number; enabled: boolean }) {
  const [risk, setRisk] = useState<PlinkoRisk>("medium");
  const [rows, setRows] = useState<PlinkoRows>(12);
  const [drop, setDrop] = useState<any>(null);
  const [falling, setFalling] = useState(false);
  const play = trpc.charityArcade.plinko.useMutation();
  const buckets = plinkoBuckets(risk, rows);

  const dropBall = async () => {
    setFalling(true);
    setDrop(null);
    const result = await play.mutateAsync({ wager, risk, rows, clientSeed: "sky-plinko" });
    if (!result.success) {
      toast.error(result.message);
      setFalling(false);
      return;
    }
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduceMotion) await new Promise((resolve) => window.setTimeout(resolve, Math.max(400, (result.rows ?? rows) * 90)));
    setDrop(result);
    setFalling(false);
    playArcadeTone(result.payout > wager ? "win" : "lose", true);
    if (result.payout > wager) celebrate("arcade-win");
  };

  useEffect(() => {
    const off = voiceActionBus.on("gaming:play", ({ kind }) => {
      if (kind === "drop") void dropBall();
    });
    const onKey = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        event.preventDefault();
        void dropBall();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      off();
      window.removeEventListener("keydown", onKey);
    };
  });

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        {PLINKO_RISKS.map((item) => (
          <button key={item} type="button" data-hawking-target={`plinko-${item}`} onClick={() => setRisk(item)} className={`rounded-full px-3 py-1 text-xs ${risk === item ? "bg-cyan-400/20 text-cyan-100" : "border border-white/10"}`}>
            {item}
          </button>
        ))}
        {PLINKO_ROW_OPTIONS.map((item) => (
          <button key={item} type="button" onClick={() => setRows(item)} className={`rounded-full px-3 py-1 text-xs ${rows === item ? "bg-amber-300 text-black" : "border border-white/10"}`}>{item} rows</button>
        ))}
        <Button data-hawking-target="plinko-drop" disabled={!enabled || play.isPending || falling} onClick={() => void dropBall()}>{falling ? "Dropping…" : "Drop ball"}</Button>
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-4" data-testid="plinko-board">
        <div className="mx-auto grid max-w-xl gap-1">
          {Array.from({ length: rows }).map((_, row) => (
            <div key={row} className="flex justify-center gap-2">
              {Array.from({ length: row + 3 }).map((__, peg) => (
                <span key={peg} className="h-2 w-2 rounded-full bg-cyan-300/70" />
              ))}
            </div>
          ))}
        </div>
        {falling && <p className="mt-3 text-center text-sm text-cyan-100">Ball dropping through the pegs…</p>}
        {drop && <p className="mt-3 text-center font-mono text-amber-200">Ball path landed bucket {drop.bucket} · {drop.multiplier}x · +{drop.payout}</p>}
        {drop && <GameImpactResult won={Number(drop.payout) > wager} winRef={`plinko:${drop.nonce ?? drop.bucket}`} />}
        <div className="mt-3 grid gap-1" style={{ gridTemplateColumns: `repeat(${buckets.length}, minmax(0, 1fr))` }}>
          {buckets.map((multiplier, index) => (
            <div key={`${multiplier}-${index}`} className={`rounded-md px-1 py-2 text-center font-mono text-[10px] ${drop?.bucket === index ? "bg-amber-400 text-black" : "bg-white/5 text-amber-100"}`}>
              {multiplier}x
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CoinflipPanel({ wager, enabled }: { wager: number; enabled: boolean }) {
  const open = trpc.charityArcade.openCoinflips.useQuery(undefined, { refetchInterval: 4000 });
  const create = trpc.charityArcade.createCoinflip.useMutation({ onSuccess: () => open.refetch() });
  const accept = trpc.charityArcade.acceptCoinflip.useMutation({ onSuccess: () => open.refetch() });
  const [flip, setFlip] = useState<any>(null);
  const [spinning, setSpinning] = useState(false);

  const challenge = async () => {
    const created = await create.mutateAsync({ stake: wager, clientSeed: "sky-flip" });
    if (!created.success) toast.error(created.message);
    else toast.success("Open challenge posted. Winner 85% · charity 10% · platform 5%.");
  };

  const take = async (id: string) => {
    setSpinning(true);
    const result = await accept.mutateAsync({ challengeId: id });
    window.setTimeout(() => setSpinning(false), 900);
    if (!result.success) toast.error(result.message);
    else {
      setFlip(result);
      if (result.youWon) celebrate("arcade-win");
    }
  };

  useEffect(() => {
    const off = voiceActionBus.on("gaming:play", ({ kind }) => {
      if (kind === "flip") void challenge();
    });
    return off;
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className={`flex h-24 w-24 items-center justify-center rounded-full border border-amber-300/40 bg-gradient-to-br from-amber-300 to-yellow-700 text-2xl font-black text-black ${spinning ? "animate-spin" : ""}`} data-testid="coinflip-coin">
          {flip?.side === "tails" ? "T" : "H"}
        </div>
        <Button data-hawking-target="coinflip-create" disabled={!enabled} onClick={() => void challenge()}>Open {wager} SKY444T challenge</Button>
      </div>
      <div className="space-y-2">
        {(open.data ?? []).length === 0 && <p className="text-sm text-white/45">No open coinflips. Create one or challenge a friend from Messages.</p>}
        {(open.data ?? []).map((row) => (
          <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 p-3 text-sm">
            <span className="min-w-0 break-all">#{row.id.slice(0, 6)} · {row.stake} SKY444T · hash {row.serverSeedHash.slice(0, 10)}</span>
            <Button size="sm" data-hawking-target="coinflip-accept" disabled={!enabled} onClick={() => void take(row.id)}>Flip coin</Button>
          </div>
        ))}
      </div>
      {flip && <p className="text-sm text-amber-100">{flip.youWon ? "You won" : "Opponent won"} · {flip.side} · winner {flip.split.winner} · charity {flip.split.charity} · platform {flip.split.platform}</p>}
      {flip && <GameImpactResult won={Boolean(flip.youWon)} winRef={`coinflip:${flip.nonce ?? flip.side}`} />}
    </div>
  );
}

function TriviaPanel({ enabled }: { enabled: boolean }) {
  const board = trpc.charityArcade.triviaBoard.useQuery(undefined, { refetchInterval: 8000 });
  const start = trpc.charityArcade.startTrivia.useMutation();
  const submit = trpc.charityArcade.submitTrivia.useMutation({ onSuccess: () => board.refetch() });
  const [run, setRun] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [left, setLeft] = useState(60);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    if (!run) return;
    setLeft(60);
    const timer = window.setInterval(() => setLeft((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [run]);

  const begin = async () => {
    if (!enabled) {
      toast.error("Sign in with PGP to play Trivia Blitz.");
      return;
    }
    const started = await start.mutateAsync();
    setRun(started);
    setAnswers({});
    setResult(null);
  };

  const finish = async () => {
    if (!run) return;
    const ordered = run.questions.map((question: { id: string }) => answers[question.id] ?? -1);
    const settled = await submit.mutateAsync({ runId: run.runId, answers: ordered });
    if (!settled.success) toast.error(settled.message);
    else {
      setResult(settled);
      if ((settled.score ?? 0) > 0) celebrate("arcade-win");
    }
    setRun(null);
  };

  const ready = useMemo(() => run && run.questions.every((question: { id: string }) => Number.isInteger(answers[question.id])), [run, answers]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button data-hawking-target="trivia-start" onClick={() => void begin()}>Start 60s blitz</Button>
        {run && <span className="font-mono text-amber-200">{left}s left</span>}
        {run && <Button disabled={!ready} onClick={() => void finish()}>Submit sprint</Button>}
      </div>
      {run && run.questions.map((question: { id: string; prompt: string; options: string[] }) => (
        <div key={question.id} className="rounded-xl border border-white/10 p-3">
          <p className="text-sm font-medium">{question.prompt}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {question.options.map((option, index) => (
              <button key={option} type="button" data-hawking-target={`trivia-${question.id}-${index}`} onClick={() => setAnswers((current) => ({ ...current, [question.id]: index }))} className={`rounded-full px-3 py-1 text-xs ${answers[question.id] === index ? "bg-cyan-400/20 text-cyan-100" : "border border-white/10"}`}>
                {option}
              </button>
            ))}
          </div>
        </div>
      ))}
      {result && <p className="text-sm text-emerald-200">Score {result.score} · +{result.payout} SKY444T · charity XP {result.charityXp}</p>}
      {result && <GameImpactResult won={Number(result.score) > 0} winRef={`trivia:${result.score}`} />}
      <div>
        <h3 className="text-sm font-semibold">Daily high scores</h3>
        {(board.data ?? []).map((row) => (
          <p key={`${row.userId}-${row.rank}`} className="font-mono text-xs text-white/60">{row.rank}. user {row.userId} · {row.score}</p>
        ))}
      </div>
    </div>
  );
}
