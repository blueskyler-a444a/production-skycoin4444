import { sseManager } from "./realtime-engine";
import { getImpactSummary } from "./ecosystem-pillars-store";
import { listMistakeJar } from "./good-karma-store";
import { listGlobalPulse } from "./growth-store";
import { getSquadLeaderboard } from "./sprint82-store";
import { summarizeTipsToday } from "./sprint79-store";

export type HomePulseWin = {
  id: string;
  label: string;
  detail: string;
  href: string;
  source: "live" | "sandbox";
};

export async function getHomePulse() {
  const [tips, jar, impact, pulse, squads] = await Promise.all([
    summarizeTipsToday(),
    listMistakeJar(50),
    getImpactSummary(),
    listGlobalPulse(16),
    getSquadLeaderboard(),
  ]);

  const recentWins: HomePulseWin[] = [];

  for (const item of pulse.items) {
    const haystack = `${item.kind} ${item.message}`.toLowerCase();
    const looksLikeWin = /(win|won|score|tip|zap|charity|squad|chest|bounty|wheel|arcade|blackjack)/.test(haystack);
    if (!looksLikeWin) continue;
    recentWins.push({
      id: `pulse-${item.id}`,
      label: `@${item.handle}`,
      detail: item.message,
      href: "/social",
      source: "sandbox",
    });
    if (recentWins.length >= 4) break;
  }

  for (const game of impact.byGame) {
    if (game.plays <= 0 || game.bestScore <= 0) continue;
    recentWins.push({
      id: `game-${game.gameId}`,
      label: game.title,
      detail: `Best stored score ${game.bestScore} across ${game.plays} sandbox play${game.plays === 1 ? "" : "s"}`,
      href: IMPACT_HREF[game.gameId] ?? "/gaming",
      source: "sandbox",
    });
    if (recentWins.length >= 6) break;
  }

  const topSquad = squads.entries.find((entry) => entry.score > 0);
  if (topSquad) {
    recentWins.push({
      id: `squad-${topSquad.squadId}`,
      label: `${topSquad.name} [${topSquad.tag}]`,
      detail: `Weekly turf score ${topSquad.score}`,
      href: "/squads",
      source: "sandbox",
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    onlineUsers: {
      value: sseManager.getOnlineUsers().length,
      source: "live" as const,
      label: "Online now",
    },
    tipsToday: {
      count: tips.count,
      amountSky444t: tips.amountSky444t,
      source: "sandbox" as const,
      label: "Tips today",
      note: "Hangout and SkyReel sandbox SKY444T tips recorded since UTC midnight.",
    },
    charityPot: {
      mistakeJarSky444t: jar.potSky444t,
      impactPoints: impact.totalPoints,
      source: "sandbox" as const,
      label: "Charity pot",
      note: impact.note,
    },
    recentWins: recentWins.slice(0, 6),
    disclaimer:
      "Online count is live presence. Tips, charity pot, and recent wins come from existing sandbox ledgers. Empty values mean nothing has been recorded yet.",
  };
}

const IMPACT_HREF: Record<string, string> = {
  "crypto-quiz": "/games/crypto-quiz",
  "token-tap": "/games/token-tap",
  "block-builder": "/games/block-builder",
  "signal-match": "/games/signal-match",
};
