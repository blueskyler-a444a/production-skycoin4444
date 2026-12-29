import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { CASUAL_GAMES, casualGameById, isCasualGameId } from "@shared/casual-play";
import { readCasualGuestToken, writeCasualGuestToken } from "@/lib/casualGuest";
import { isPlayMuted, prefersReducedMotion, setPlayMuted } from "@/lib/playFx";
import { PlayShareCard } from "@/components/play/PlayShareCard";
import { Button } from "@/components/ui/button";
import type { CasualGameHandle } from "@/games/types";

const Game2048 = lazy(() => import("@/games/Game2048"));
const GameSnake = lazy(() => import("@/games/GameSnake"));
const GameStack = lazy(() => import("@/games/GameStack"));
const GameFlap = lazy(() => import("@/games/GameFlap"));
const GameMatch3 = lazy(() => import("@/games/GameMatch3"));
const GameRunner = lazy(() => import("@/games/GameRunner"));
const GameWord = lazy(() => import("@/games/GameWord"));
const GameTrivia = lazy(() => import("@/games/GameTrivia"));
const GameMines = lazy(() => import("@/games/GameMines"));
const GameHilo = lazy(() => import("@/games/GameHilo"));
const GameDice = lazy(() => import("@/games/GameDice"));

const GAME_VIEW = {
  "2048": Game2048,
  snake: GameSnake,
  stack: GameStack,
  flap: GameFlap,
  match3: GameMatch3,
  runner: GameRunner,
  word: GameWord,
  trivia: GameTrivia,
  mines: GameMines,
  hilo: GameHilo,
  dice: GameDice,
} as const;

export default function PlayGame() {
  const [, params] = useRoute("/play/:gameId");
  const gameId = params?.gameId ?? "";
  const game = casualGameById(gameId);
  const { isAuthenticated } = useAuth();
  const [guestToken, setGuestToken] = useState<string | null>(() => readCasualGuestToken());
  const [daily, setDaily] = useState(true);
  const [muted, setMuted] = useState(() => isPlayMuted());
  const [runKey, setRunKey] = useState(0);
  const [seed, setSeed] = useState<number | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [hud, setHud] = useState({ score: 0, combo: 0, moves: 0 });
  const [result, setResult] = useState<null | {
    score: number;
    personalBest: number;
    beatBest: boolean;
    streak: number;
    sky444t: number;
    charityXp: number;
    demoChips: number;
    chipsEarned: number;
    signInToSave: boolean;
    achievements: Array<{ id: string; title: string }>;
  }>(null);
  const [period, setPeriod] = useState<"daily" | "weekly" | "all">("daily");
  const startedAt = useRef(Date.now());
  const finished = useRef(false);
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);

  const startGuest = trpc.casualPlay.startGuest.useMutation();
  const startRun = trpc.casualPlay.startRun.useMutation();
  const submitScore = trpc.casualPlay.submitScore.useMutation();
  const refill = trpc.casualPlay.refillDemoChips.useMutation();
  const profile = trpc.casualPlay.profile.useQuery({ guestToken: guestToken ?? undefined });
  const board = trpc.casualPlay.leaderboard.useQuery(
    { gameId: isCasualGameId(gameId) ? gameId : "2048", period },
    { enabled: isCasualGameId(gameId) },
  );

  useEffect(() => {
    if (isAuthenticated || guestToken) return;
    void startGuest.mutateAsync().then((session) => {
      writeCasualGuestToken(session.token);
      setGuestToken(session.token);
    }).catch(() => setStartError("Could not start a guest session. Tap Play again."));
  }, [guestToken, isAuthenticated, startGuest]);

  const begin = useCallback(async () => {
    if (!game) return;
    if (!isAuthenticated && !guestToken) return;
    finished.current = false;
    setResult(null);
    setStartError(null);
    setHud({ score: 0, combo: 0, moves: 0 });
    try {
      const run = await startRun.mutateAsync({
        gameId: game.id,
        daily,
        guestToken: isAuthenticated ? undefined : guestToken ?? undefined,
      });
      if (!run.success) {
        setStartError(run.message);
        return;
      }
      setRunId(run.runId);
      setSeed(run.seed);
      startedAt.current = Date.now();
      setRunKey((value) => value + 1);
    } catch (error) {
      setStartError(error instanceof Error ? error.message : "Could not start a run.");
    }
  }, [daily, game, guestToken, isAuthenticated, startRun]);

  useEffect(() => {
    void begin();
    // Restart when the cabinet, daily mode, or guest session changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.id, daily, guestToken, isAuthenticated]);

  const finish = useCallback(async (payload: { score: number; combo: number; moves: number }) => {
    if (!runId || finished.current) return;
    finished.current = true;
    try {
      const saved = await submitScore.mutateAsync({
        runId,
        score: payload.score,
        durationMs: Date.now() - startedAt.current,
        combo: payload.combo,
        moves: payload.moves,
        guestToken: isAuthenticated ? undefined : guestToken ?? undefined,
      });
      setResult({
        score: saved.score,
        personalBest: saved.personalBest,
        beatBest: saved.beatBest,
        streak: saved.streak,
        sky444t: saved.sky444t,
        charityXp: saved.charityXp,
        demoChips: saved.demoChips,
        chipsEarned: saved.chipsEarned,
        signInToSave: saved.signInToSave,
        achievements: saved.achievements,
      });
      void board.refetch();
      void profile.refetch();
    } catch (error) {
      setResult({
        score: payload.score,
        personalBest: payload.score,
        beatBest: false,
        streak: profile.data?.streak ?? 0,
        sky444t: 0,
        charityXp: 0,
        demoChips: profile.data?.demoChips ?? 80,
        chipsEarned: 0,
        signInToSave: !isAuthenticated,
        achievements: [],
      });
      console.warn(error instanceof Error ? error.message : "Score could not be saved");
    }
  }, [board, guestToken, isAuthenticated, profile, runId, submitScore]);

  if (!game || !isCasualGameId(gameId)) {
    return (
      <div className="container mx-auto px-4 py-10 text-white">
        <p>Unknown Quick Play cabinet.</p>
        <Link href="/play" className="text-cyan-300 underline">Back to Quick Play</Link>
      </div>
    );
  }

  const GameView = GAME_VIEW[game.id];
  const handle: CasualGameHandle | null = seed == null ? null : {
    seed,
    muted,
    reducedMotion,
    onHud: setHud,
    onFinish: (payload) => { void finish(payload); },
  };

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="container mx-auto max-w-5xl space-y-4 px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/play" className="font-mono text-xs text-cyan-300">Quick Play</Link>
            <h1 className="text-2xl font-black sm:text-3xl">{game.title}</h1>
            <p className="text-xs text-white/50">{game.blurb}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" data-testid="play-mute" onClick={() => { const next = !muted; setMuted(next); setPlayMuted(next); }}>
              {muted ? "Unmute" : "Mute"}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setDaily((value) => !value)}>
              {daily ? "Daily seed" : "Free play"}
            </Button>
            <Button type="button" size="sm" data-testid="play-restart" onClick={() => void begin()}>Play again</Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <Hud label="Score" value={hud.score} />
          <Hud label="Combo" value={hud.combo} />
          <Hud label="Best" value={profile.data?.bests[game.id] ?? 0} />
          <Hud label="Streak" value={profile.data?.streak ?? 0} />
          <Hud label="Chips" value={profile.data?.demoChips ?? 80} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 p-3">
          <p className="text-xs text-white/55">Demo chips have $0 cash value. Daily streaks add bonus chips.</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            data-testid="play-refill"
            onClick={() => {
              void refill.mutateAsync({ guestToken: isAuthenticated ? undefined : guestToken ?? undefined }).then(() => profile.refetch());
            }}
          >
            Free chip refill
          </Button>
        </div>

        {startError && (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm">
            {startError}{" "}
            <button type="button" className="underline" onClick={() => void begin()}>Play again</button>
          </div>
        )}

        <div className="mx-auto w-full max-w-[420px] rounded-3xl border border-white/10 bg-black/30 p-3 sm:p-4">
          <Suspense fallback={<div className="skeleton h-64 w-full" />}>
            {handle ? <GameView key={runKey} {...handle} /> : <p className="p-8 text-center text-sm text-white/50">Starting a fresh run…</p>}
          </Suspense>
        </div>

        {result && (
          <div className="space-y-3 rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4" data-testid="play-result">
            <p className="text-lg font-bold">Run over · {result.score}</p>
            <p className="text-sm text-white/60">Personal best {result.personalBest} · streak {result.streak} days</p>
            {result.chipsEarned > 0 && <p className="text-xs text-amber-200">+{result.chipsEarned} demo chips · balance {result.demoChips}</p>}
            {result.sky444t > 0 && <p className="text-xs text-amber-200">+{result.sky444t} sandbox SKY444T · +{result.charityXp} charity XP</p>}
            {result.achievements.length > 0 && (
              <p className="text-xs text-cyan-200">Badges: {result.achievements.map((item) => item.title).join(", ")}</p>
            )}
            {result.signInToSave && (
              <p className="rounded-xl border border-cyan-400/30 bg-cyan-400/10 p-3 text-sm" data-testid="play-signin-prompt">
                High score saved for this guest session. <Link href="/login" className="underline">Sign in</Link> to keep it on your account.
              </p>
            )}
            <PlayShareCard gameTitle={game.title} score={result.score} streak={result.streak} />
            <Button type="button" data-testid="play-again" onClick={() => void begin()}>Play again</Button>
          </div>
        )}

        <div className="rounded-2xl border border-white/10 p-4">
          <div className="mb-3 flex flex-wrap gap-2">
            {(["daily", "weekly", "all"] as const).map((item) => (
              <button key={item} type="button" onClick={() => setPeriod(item)} className={`rounded-full px-3 py-1 text-xs ${period === item ? "bg-cyan-400/20 text-cyan-100" : "border border-white/10"}`}>
                {item === "all" ? "All-time" : item}
              </button>
            ))}
          </div>
          {(board.data ?? []).length === 0 ? (
            <p className="text-sm text-white/45">No stored scores yet. Finish a run to open the board.</p>
          ) : (
            <div className="space-y-1 text-sm">
              {(board.data ?? []).map((row) => (
                <div key={`${row.rank}-${row.displayName}`} className="flex justify-between font-mono">
                  <span>{row.rank}. {row.displayName}</span>
                  <span>{row.score}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {CASUAL_GAMES.filter((item) => item.id !== game.id).map((item) => (
            <Link key={item.id} href={item.href} className="rounded-full border border-white/10 px-3 py-1 text-xs">{item.title}</Link>
          ))}
          <Link href="/play" className="rounded-full border border-cyan-400/30 px-3 py-1 text-xs text-cyan-200">All cabinets</Link>
        </div>
      </div>
    </div>
  );
}

function Hud({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-white/10 p-3">
      <p className="text-[10px] uppercase tracking-wider text-white/40">{label}</p>
      <p className="font-mono text-2xl font-black">{value}</p>
    </div>
  );
}
