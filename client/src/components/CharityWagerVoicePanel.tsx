import { useEffect, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { CHARITY_CAUSES } from "@shared/ecosystem-impact";
import { WAGER_PRESET_CHIPS } from "@shared/engagement";
import { voiceActionBus } from "@/lib/voiceActionBus";
import { useOptionalVoiceAccessibility } from "@/contexts/VoiceAccessibilityContext";

const PLAY_GAMES = [
  { id: "dice", label: "Roll", pick: "over" },
  { id: "wheel", label: "Spin", pick: "spin" },
  { id: "coinflip", label: "Flip", pick: "heads" },
] as const;

export function CharityWagerVoicePanel() {
  const { isAuthenticated } = useAuth();
  const a11y = useOptionalVoiceAccessibility();
  const [wager, setWager] = useState(5);
  const [gameIndex, setGameIndex] = useState(0);
  const treasury = trpc.ecosystemPillars.treasury.useQuery();
  const hud = trpc.engagement.hud.useQuery();
  const sandbox = treasury.data?.financialSandboxEnabled ?? false;
  const play = trpc.ecosystemPillars.wager.useMutation({
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.message);
        a11y?.announce(result.message);
        return;
      }
      const summary = result.won
        ? `Win. Payout ${result.payout}. Charity impact ${result.charityPoints}.`
        : `Round settled. Charity impact ${result.charityPoints}.`;
      toast.success(summary);
      a11y?.announce(summary);
      treasury.refetch();
      hud.refetch();
    },
  });

  const place = (kind: "roll" | "spin" | "flip" | "play" | "drop") => {
    const game = kind === "spin" ? PLAY_GAMES[1] : kind === "flip" ? PLAY_GAMES[2] : kind === "roll" ? PLAY_GAMES[0] : PLAY_GAMES[gameIndex];
    play.mutate({
      game: game.id,
      wager,
      causeId: CHARITY_CAUSES[0].id,
      charityBoostBps: 0,
      pick: game.pick,
      clientSeed: "sky-voice-charity",
    });
  };

  useEffect(() => {
    const offBet = voiceActionBus.on("gaming:bet", ({ amount }) => setWager(amount));
    const offPlay = voiceActionBus.on("gaming:play", ({ kind }) => place(kind));
    const offAction = voiceActionBus.on("gaming:action", ({ action }) => {
      if (action === "switch-game") setGameIndex((i) => (i + 1) % PLAY_GAMES.length);
      if (action === "check-balance") {
        const balance = treasury.data?.userBalance ?? 0;
        toast.message(`Balance ${balance} SKY444T`);
        a11y?.announce(`Balance ${balance} SKY444T`);
      }
      if (action === "cash-out") {
        toast.message("No fiat cash-out. SKY444T stays an in-app utility credit.");
        a11y?.announce("No fiat cash out. Charity impact stays on the sandbox ledger.");
      }
      if (action === "claim-bonus") {
        toast.message("Daily quests and streak bonuses live on this gaming hub.");
        a11y?.announce("Check daily quests on the gaming hub for streak bonuses.");
      }
    });
    return () => {
      offBet();
      offPlay();
      offAction();
    };
  }, [a11y, play, treasury.data?.userBalance, wager, gameIndex]);

  return (
    <section className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4" data-testid="charity-wager-controls">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] tracking-[0.2em] text-amber-200">HANDS-FREE CHARITY WAGER</p>
          <h2 className="text-lg font-semibold">Bet, roll, spin, or flip for Charity Impact</h2>
        </div>
        <Link href="/gaming-for-charity" className="text-xs text-amber-200 underline">Full play-to-impact hub</Link>
      </div>
      <p className="mt-2 text-xs text-white/50">Sandbox SKY444T only. Say bet 5, then roll, spin, flip, or play. No real-money wagering.</p>
      {!sandbox && <p className="mt-2 text-xs text-amber-300">Wager games stay fail-closed while ENABLE_FINANCIAL_FEATURES is false.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {[1, 2, 5, 10, 25, ...WAGER_PRESET_CHIPS.filter((chip) => ![1, 2, 5, 10].includes(chip))].map((chip) => (
          <button
            key={chip}
            type="button"
            data-hawking-target={`bet-${chip}`}
            onClick={() => setWager(chip)}
            className={`rounded-full border px-3 py-1 font-mono text-xs ${wager === chip ? "border-amber-300 bg-amber-300/20 text-amber-100" : "border-amber-300/30 text-amber-200"}`}
          >
            Bet {chip}
          </button>
        ))}
      </div>
      <p className="mt-2 font-mono text-xs text-white/60">Selected wager {wager} SKY444T · game {PLAY_GAMES[gameIndex].label}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {PLAY_GAMES.map((game, index) => (
          <Button
            key={game.id}
            data-hawking-target={`play-${game.id}`}
            disabled={!sandbox || !isAuthenticated || play.isPending}
            onClick={() => {
              setGameIndex(index);
              place(game.id === "dice" ? "roll" : game.id === "wheel" ? "spin" : "flip");
            }}
          >
            {game.label}
          </Button>
        ))}
        <Button
          data-hawking-target="play-selected"
          variant="outline"
          disabled={!sandbox || !isAuthenticated || play.isPending}
          onClick={() => place("play")}
        >
          Play
        </Button>
      </div>
      {!isAuthenticated && <p className="mt-2 text-xs text-white/50"><Link href="/login" className="text-cyan-300 underline">Sign in with PGP</Link> to wager earned test tokens.</p>}
    </section>
  );
}
