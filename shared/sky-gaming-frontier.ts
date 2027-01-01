/**
 * SkyGaming expansion + lawful "crazy frontier" depth.
 *
 * Hard guardrails, by construction:
 * - NO gambling: no stakes, no wagering, no cash-out, no loot boxes,
 *   no purchasable chance. Prizes are karma, badges, cosmetic
 *   collectibles, and charity pools in simulated credits.
 * - NO evasion/laundering/sanctions or tax dodging/scams/pumping:
 *   prediction markets are paper information tools with calibration,
 *   rarity is verifiable supply, odds are transparent and earned-only.
 * - Simulated credits only. Nothing here moves real money, mints or
 *   transfers tokens, custodies wallets, or touches mainnet.
 * - Agents are always labeled; consequential actions need human approval.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const round2 = (n: number) => Math.round(n * 100) / 100;

export const LAWFUL_FRONTIER_GUARDRAILS = {
  gambling: "none — no stakes, wagering, cash-out, loot boxes, or purchasable chance",
  banned: ["gambling", "evasion", "money laundering", "sanctions dodging", "tax dodging", "scams", "price pumping", "wash trading", "fake engagement"],
  allowedWild: [
    "paper prediction markets as information tools with calibration",
    "skill tournaments with charity pools in simulated credits",
    "agent escrow/reputation/treasury policy simulation",
    "ZK-style selective disclosure, personhood, forward secrecy",
    "digital twin HOPE negotiation with human approval",
    "dream studio, living map, verifiable rarity collectibles",
    "provably fair earned-only mechanics with transparent odds",
  ],
  credits: "simulated credits only; never real money, never cash-out",
} as const;

/* ================= SkyGaming catalog ================= */

export type GameCategory = "chess" | "strategy-mind" | "word-knowledge" | "coop-social" | "creator";
export type SkyGame = {
  id: string; title: string; category: GameCategory; kidSafe: boolean;
  skillBased: true; gambling: false; payToWin: false; teaches: string;
};

export const SKY_GAMES: SkyGame[] = [
  { id: "chess-blitz", title: "Chess Blitz Arena", category: "chess", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "calculation and calm under time pressure" },
  { id: "chess-bullet", title: "Chess Bullet Arena", category: "chess", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "pattern speed" },
  { id: "chess-puzzles", title: "Chess Puzzles", category: "chess", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "tactics" },
  { id: "puzzle-rush", title: "Puzzle Rush", category: "chess", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "tactical fluency" },
  { id: "go", title: "Go", category: "strategy-mind", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "territory and patience" },
  { id: "checkers", title: "Checkers", category: "strategy-mind", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "forced sequences" },
  { id: "reversi", title: "Reversi", category: "strategy-mind", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "corner control" },
  { id: "backgammon-skill", title: "Backgammon Skill Mode", category: "strategy-mind", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "probability literacy; dice are provably fair, never wagered" },
  { id: "tower-defense", title: "Sky Tower Defense", category: "strategy-mind", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "resource allocation" },
  { id: "city-builder", title: "Living City Builder", category: "strategy-mind", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "systems thinking tied to the living map" },
  { id: "trading-league", title: "Paper Trading League", category: "strategy-mind", kidSafe: false, skillBased: true, gambling: false, payToWin: false, teaches: "risk-adjusted paper strategy; simulated only" },
  { id: "word-duels", title: "Word Duels", category: "word-knowledge", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "vocabulary" },
  { id: "trivia-leagues", title: "SkySchool Trivia Leagues", category: "word-knowledge", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "subject mastery" },
  { id: "language-games", title: "Language Games", category: "word-knowledge", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "conversation practice" },
  { id: "live-quiz", title: "SkyLive Quiz Battles", category: "word-knowledge", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "recall under friendly pressure" },
  { id: "coop-quests", title: "Co-op Quests with Agent Teammates", category: "coop-social", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "teamwork; agents labeled and policy-capped" },
  { id: "party-rooms", title: "SkyChat Party Games", category: "coop-social", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "social play in moderated rooms" },
  { id: "family-night", title: "Family Game Night", category: "coop-social", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "parent-controlled family play" },
  { id: "boss-battle", title: "Community Boss Battle for Charity", category: "coop-social", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "collective effort converts to charity pool credits" },
  { id: "creator-games", title: "Creator Games", category: "creator", kidSafe: true, skillBased: true, gambling: false, payToWin: false, teaches: "build, publish, remix in Dream Studio" },
];

export function gamesFor(input: { category?: GameCategory; kidSafeOnly?: boolean }) {
  return SKY_GAMES.filter((g) => (!input.category || g.category === input.category) && (!input.kidSafeOnly || g.kidSafe));
}

/* ================= Chess Universe ================= */

export function chessTimeControl(kind: "bullet" | "blitz" | "rapid" | "classical") {
  const table = { bullet: { baseSec: 60, incrementSec: 0 }, blitz: { baseSec: 180, incrementSec: 2 }, rapid: { baseSec: 600, incrementSec: 5 }, classical: { baseSec: 1800, incrementSec: 30 } } as const;
  return { kind, ...table[kind], rated: true, takebacks: kind === "classical" ? "by agreement" : "none in rated arena" };
}

export function puzzleRushScore(input: { solved: number; failed: number; secondsUsed: number; limitSec?: number }) {
  const limit = input.limitSec ?? 180;
  const overtime = Math.max(0, input.secondsUsed - limit);
  const score = Math.max(0, input.solved * 10 - input.failed * 5 - Math.floor(overtime / 10));
  return { score, karmaEarned: Math.min(30, Math.floor(score / 5)), note: "Skill only; no entry fee, no chance prizes." };
}

/** HOPE coach hook: classify a move from engine-style centipawn loss. */
export function hopeCoachMove(input: { centipawnLoss: number; bestMove: string; playedMove: string; phase: "opening" | "middlegame" | "endgame" }) {
  const verdict = input.centipawnLoss >= 300 ? "blunder" : input.centipawnLoss >= 100 ? "mistake" : input.centipawnLoss >= 50 ? "inaccuracy" : "good";
  return {
    verdict,
    coach: verdict === "good"
      ? `HOPE coach: ${input.playedMove} keeps the plan.`
      : `HOPE coach: ${input.playedMove} loses ground; ${input.bestMove} was stronger. Review this ${input.phase} pattern in SkySchool.`,
    lessonSku: input.phase === "endgame" ? "SCH-CHESS-ENDGAME" : input.phase === "opening" ? "SCH-CHESS-OPENING" : "SCH-CHESS-TACTICS",
    labeledAi: true,
  };
}

export function chessTrainerPlan(input: { rating: number; focus: "opening" | "endgame" | "tactics" }) {
  const band = input.rating < 1000 ? "foundations" : input.rating < 1600 ? "club" : "advanced";
  return {
    band, focus: input.focus,
    dailyMinutes: band === "foundations" ? 10 : band === "club" ? 20 : 30,
    drills: input.focus === "opening"
      ? ["one repertoire line to move 10", "punish early queen sorties", "development race puzzle set"]
      : input.focus === "endgame"
        ? ["king and pawn opposition", "rook endgame checking distance", "convert a one-pawn edge vs HOPE"]
        : ["mate in two ladder", "discovered attack set", "deflection review"],
    karmaPerSession: 10,
  };
}

export function clubLeagueStandings(results: Array<{ player: string; wins: number; draws: number; losses: number }>) {
  return results
    .map((r) => ({ ...r, points: r.wins + r.draws * 0.5, games: r.wins + r.draws + r.losses }))
    .sort((a, b) => b.points - a.points || a.losses - b.losses);
}

export function simulEvent(input: { host: string; hostRating: number; boards: number; charityPoolCredits: number }) {
  if (input.boards < 1 || input.boards > 50) throw new Error("Simul boards must be 1..50.");
  return {
    host: input.host, boards: input.boards,
    format: "One strong player faces the community; spectators on SkyLive with moderated chat.",
    charityPoolCredits: Math.max(0, input.charityPoolCredits),
    prizes: "karma and badges; charity pool directed by community vote",
    gambling: "none",
  };
}

export function kidChessSchool(input: { ageBand: "under-13" | "13-17" | "adult"; parentApproved: boolean; chatEnabled: boolean }) {
  const kid = input.ageBand !== "adult";
  return {
    allowed: !kid || input.parentApproved,
    chat: kid ? "off by default; parent may enable moderated club chat" : input.chatEnabled ? "on" : "off",
    publicProfile: kid ? "never public" : "member-controlled",
    opponents: kid ? "verified club members and labeled HOPE coach only" : "open arena",
  };
}

/* ================= Strategy & Mind ================= */

/** Reversi: count flips for a move on an 8x8 board of 'B'|'W'|'.'. */
export function reversiFlips(board: string[], row: number, col: number, color: "B" | "W"): number {
  if (board.length !== 8 || board.some((r) => r.length !== 8)) throw new Error("Board must be 8x8.");
  if (board[row]?.[col] !== ".") return 0;
  const foe = color === "B" ? "W" : "B";
  let flips = 0;
  for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]] as const) {
    let r = row + dr, c = col + dc, run = 0;
    while (board[r]?.[c] === foe) { run++; r += dr; c += dc; }
    if (run > 0 && board[r]?.[c] === color) flips += run;
  }
  return flips;
}

export function checkersCaptureAvailable(pieces: Array<{ row: number; col: number; color: "red" | "black"; king: boolean }>, boardOccupied: Set<string>, color: "red" | "black") {
  const foe = color === "red" ? "black" : "red";
  const foeAt = new Set(pieces.filter((p) => p.color === foe).map((p) => `${p.row},${p.col}`));
  return pieces.filter((p) => p.color === color).some((p) => {
    const dirs = p.king ? [[-1,-1],[-1,1],[1,-1],[1,1]] : color === "red" ? [[-1,-1],[-1,1]] : [[1,-1],[1,1]];
    return dirs.some(([dr, dc]) => foeAt.has(`${p.row + dr!},${p.col + dc!}`) && !boardOccupied.has(`${p.row + 2 * dr!},${p.col + 2 * dc!}`));
  });
}

export function goScoreEstimate(input: { blackStones: number; whiteStones: number; blackTerritory: number; whiteTerritory: number; komi?: number }) {
  const black = input.blackStones + input.blackTerritory;
  const white = input.whiteStones + input.whiteTerritory + (input.komi ?? 6.5);
  return { black, white, leader: black === white ? "even" : black > white ? "black" : "white", margin: round2(Math.abs(black - white)) };
}

export function towerDefenseWave(input: { wave: number; towers: number; creditsEarned: number }) {
  const enemies = 5 + input.wave * 3;
  const power = input.towers * 10;
  const held = power >= enemies * 4;
  return { wave: input.wave, enemies, held, karmaEarned: held ? Math.min(25, 5 + input.wave) : 2, credits: "simulated only; towers never bought with real money" };
}

export function cityBuilderTick(input: { population: number; happiness01: number; treasuryCredits: number; mapPinsActive: number }) {
  const growth = Math.round(input.population * (clamp01(input.happiness01) - 0.45) * 0.05) + input.mapPinsActive * 2;
  return {
    population: Math.max(0, input.population + growth),
    treasuryCredits: Math.max(0, input.treasuryCredits + Math.round(growth * 0.5)),
    note: "City grows with living-map activity: events, services, chess nights, charity drives.",
  };
}

export function tradingLeagueScore(input: { returnPct: number; maxDrawdownPct: number; trades: number; ruleBreaks: number }) {
  const score = round2(input.returnPct - Math.abs(input.maxDrawdownPct) * 0.5 - input.ruleBreaks * 5);
  return { score, eligible: input.trades >= 5 && input.ruleBreaks === 0, note: "Paper only; risk-adjusted; rule breaks disqualify. No live trading, no promised returns." };
}

/* ================= Word & Knowledge ================= */

export function wordDuelScore(input: { word: string; timeSec: number; streak: number }) {
  const letters = input.word.replace(/[^a-z]/gi, "").length;
  const rare = (input.word.match(/[jqxz]/gi) ?? []).length;
  const speedBonus = input.timeSec <= 10 ? 5 : input.timeSec <= 20 ? 2 : 0;
  return { points: letters + rare * 3 + speedBonus + Math.min(10, input.streak), karmaEarned: Math.min(20, letters + rare) };
}

export function triviaLeague(input: { subject: string; correct: number; total: number; secondsPerQuestion: number }) {
  if (input.total <= 0) throw new Error("total must be positive.");
  const accuracy = clamp01(input.correct / input.total);
  return {
    subject: input.subject, accuracyPct: Math.round(accuracy * 100),
    points: Math.round(accuracy * 100 + Math.max(0, 10 - input.secondsPerQuestion)),
    certificateEligible: accuracy >= 0.9 && input.total >= 20,
    note: "Tied to SkySchool subjects; certificates only when earned and verified.",
  };
}

export function languageGame(input: { language: string; phrasesCorrect: number; phrasesTotal: number; partnerVerified: boolean }) {
  return {
    language: input.language,
    masteryPct: input.phrasesTotal ? Math.round((input.phrasesCorrect / input.phrasesTotal) * 100) : 0,
    safety: input.partnerVerified ? "verified partner; reporting available" : "HOPE practice partner (labeled AI) until a verified human match",
  };
}

export function liveQuizBattle(input: { players: number; questions: number; charityPoolCredits: number }) {
  return {
    players: Math.max(0, input.players), questions: Math.max(0, input.questions),
    format: "SkyLive quiz with moderated chat and labeled agent host",
    charityPoolCredits: Math.max(0, input.charityPoolCredits),
    prizes: "karma, badges, charity direction — never cash",
  };
}

/* ================= Co-op & Social ================= */

export function agentTeammatePolicy(input: { agentId: string; difficulty: "easy" | "medium" | "hard"; humanCount: number }) {
  return {
    agent: `${input.agentId} (AI agent teammate)`,
    labeled: true,
    skillCap: input.difficulty === "easy" ? 0.4 : input.difficulty === "medium" ? 0.65 : 0.85,
    rule: input.humanCount === 0 ? "Solo practice vs HOPE team allowed; rated co-op needs at least one human." : "Agent supports, humans lead; agent cannot claim human rewards.",
  };
}

export function familyGameNight(input: { kidIds: string[]; parentApproved: boolean; minutes: number }) {
  return {
    allowed: input.parentApproved,
    players: input.kidIds.length + 1,
    sessionCapMinutes: Math.min(120, Math.max(0, input.minutes)),
    chat: "family room only", purchases: "none — no pay-to-win, no loot boxes",
    karmaPool: "family karma pool grows together",
  };
}

export function communityBossBattle(input: { participants: number; damagePerParticipant: number; bossHp: number; charityPoolCredits: number }) {
  const damage = Math.max(0, input.participants) * Math.max(0, input.damagePerParticipant);
  const defeated = damage >= input.bossHp;
  return {
    damage, bossHp: input.bossHp, defeated,
    charityReleasedCredits: defeated ? Math.max(0, input.charityPoolCredits) : 0,
    note: "Collective skill effort releases a pre-funded charity pool in simulated credits. Nobody stakes anything.",
  };
}

/* ================= Creator Games ================= */

export function creatorGamePublish(input: { creatorId: string; title: string; priceCredits: number; kidSafe: boolean; remixOf?: string }) {
  if (input.priceCredits < 0 || input.priceCredits > 1000) throw new Error("Price must be 0..1000 simulated credits.");
  return {
    sku: `GAME-${sha256(`${input.creatorId}:${input.title}`).slice(0, 10).toUpperCase()}`,
    title: input.title, creatorId: input.creatorId, priceCredits: input.priceCredits,
    kidSafe: input.kidSafe, remixOf: input.remixOf ?? null,
    revenueShare: { creatorPct: 70, platformPct: 20, charityPct: 10 },
    review: "Trust & safety review before shop listing; copyright workflow applies.",
    ownership: "Creator owns the game; remix keeps attribution chain.",
  };
}

export function creatorRevenueSplit(input: { salesCredits: number; creatorPct?: number; charityPct?: number }) {
  const creatorPct = input.creatorPct ?? 70;
  const charityPct = input.charityPct ?? 10;
  if (creatorPct + charityPct > 100) throw new Error("Shares exceed 100%.");
  const creator = Math.floor((input.salesCredits * creatorPct) / 100);
  const charity = Math.floor((input.salesCredits * charityPct) / 100);
  return { creator, charity, platform: input.salesCredits - creator - charity, credits: "simulated only; payouts disabled until legal/payment verification" };
}

export function gameJam(input: { theme: string; entrants: number; days: number }) {
  return {
    theme: input.theme, entrants: Math.max(0, input.entrants), days: Math.min(14, Math.max(1, input.days)),
    judging: "community play + creator panel; agent judges labeled and advisory only",
    prizes: "karma, badges, shop featuring, charity pool direction",
  };
}

/* ================= Seasonal & Live ================= */

export function tournamentBracket(entrants: Array<{ player: string; rating: number }>) {
  const seeded = [...entrants].sort((a, b) => b.rating - a.rating);
  const matches: Array<{ seedA: number; a: string; seedB: number; b: string }> = [];
  for (let i = 0; i < Math.floor(seeded.length / 2); i++) {
    const a = seeded[i]!, b = seeded[seeded.length - 1 - i]!;
    matches.push({ seedA: i + 1, a: a.player, seedB: seeded.length - i, b: b.player });
  }
  return { matches, byes: seeded.length % 2 ? [seeded[Math.floor(seeded.length / 2)]!.player] : [], seeding: "rating-based; no entry stakes" };
}

export function charityPoolAllocation(input: { poolCredits: number; winners: Array<{ player: string; place: number; charityId: string }> }) {
  const weights = [0.5, 0.3, 0.2];
  return input.winners.slice(0, 3).map((w, i) => ({
    player: w.player, place: w.place, charityId: w.charityId,
    directedCredits: Math.floor(input.poolCredits * (weights[i] ?? 0)),
    note: "Winner directs simulated credits to a verified charity; winner receives karma/badge, not cash.",
  }));
}

export function spectateReplay(input: { matchId: string; playersConsent: boolean; commentatorAgent: boolean }) {
  return {
    matchId: input.matchId,
    spectating: input.playersConsent ? "live on SkyLive, moderated chat" : "blocked until both players consent",
    replayId: `replay:${input.matchId}`,
    commentator: input.commentatorAgent ? "labeled AI agent commentator; human commentators welcome" : "human or none",
  };
}

/* ================= Fair play ================= */

export function eloUpdate(input: { ratingA: number; ratingB: number; scoreA: 0 | 0.5 | 1; k?: number }) {
  const k = input.k ?? 32;
  const expectedA = 1 / (1 + 10 ** ((input.ratingB - input.ratingA) / 400));
  const delta = Math.round(k * (input.scoreA - expectedA));
  return { ratingA: input.ratingA + delta, ratingB: input.ratingB - delta, expectedA: round2(expectedA) };
}

export function fairMatchmaking(players: Array<{ userId: string; rating: number; personhoodVerified: boolean }>, maxGap = 200) {
  const eligible = players.filter((p) => p.personhoodVerified).sort((a, b) => a.rating - b.rating);
  const pairs: Array<{ a: string; b: string; gap: number }> = [];
  const used = new Set<string>();
  for (const p of eligible) {
    if (used.has(p.userId)) continue;
    const q = eligible.find((c) => c.userId !== p.userId && !used.has(c.userId) && Math.abs(c.rating - p.rating) <= maxGap);
    if (q) { pairs.push({ a: p.userId, b: q.userId, gap: Math.abs(q.rating - p.rating) }); used.add(p.userId); used.add(q.userId); }
  }
  return { pairs, waiting: eligible.filter((p) => !used.has(p.userId)).map((p) => p.userId), excludedUnverified: players.filter((p) => !p.personhoodVerified).map((p) => p.userId) };
}

export function antiCheatSignals(input: { engineMatchPct: number; moveTimeVarianceMs: number; ratingJump30d: number; duplicateAccounts: number }) {
  const reasons: string[] = [];
  let score = 0;
  if (input.engineMatchPct > 92) { score += 0.45; reasons.push("Engine-match rate far above human norms."); }
  if (input.moveTimeVarianceMs < 50) { score += 0.2; reasons.push("Robotic move timing."); }
  if (input.ratingJump30d > 400) { score += 0.2; reasons.push("Implausible rating jump."); }
  if (input.duplicateAccounts > 0) { score += 0.15; reasons.push("Duplicate accounts detected."); }
  return {
    score: round2(clamp01(score)), reasons,
    action: score >= 0.6 ? "human review queue; no automatic ban; appealable" : score >= 0.3 ? "watchlist with transparent notice" : "none",
  };
}

export function parentalGameControls(input: { ageBand: "under-13" | "13-17" | "adult"; dailyMinuteCap: number; allowChat: boolean; allowCreatorGames: boolean }) {
  const kid = input.ageBand !== "adult";
  return {
    dailyMinuteCap: kid ? Math.min(120, Math.max(0, input.dailyMinuteCap)) : Math.max(0, input.dailyMinuteCap),
    chat: kid && input.ageBand === "under-13" ? "off" : input.allowChat ? "moderated" : "off",
    creatorGames: kid ? "kid-safe reviewed only" : input.allowCreatorGames ? "reviewed catalog" : "off",
    spending: "none — games never sell chance or power",
  };
}

/* ================= Lawful frontier: prediction information markets ================= */

/**
 * Paper prediction market as an INFORMATION tool. Participants forecast
 * with capped paper credits, are scored on calibration (Brier/log), and
 * can never cash out. The output is a probability estimate + calibration
 * record, not a wager.
 */
export class PredictionInfoMarket {
  private forecasts = new Map<string, number>(); // userId -> prob yes
  private resolved: boolean | null = null;
  readonly question: string;
  readonly maxPaperCreditsPerUser: number;
  constructor(question: string, maxPaperCreditsPerUser = 100) {
    this.question = question;
    this.maxPaperCreditsPerUser = maxPaperCreditsPerUser;
  }
  forecast(userId: string, probYes: number, paperCredits: number) {
    if (this.resolved !== null) throw new Error("Market resolved.");
    if (!(probYes > 0 && probYes < 1)) throw new Error("Probability must be between 0 and 1 exclusive.");
    if (paperCredits <= 0 || paperCredits > this.maxPaperCreditsPerUser) throw new Error(`Paper credits capped at ${this.maxPaperCreditsPerUser} per user (anti-whale, anti-gambling).`);
    this.forecasts.set(userId, probYes);
    return { userId, probYes, paperCredits, cashOut: "never — information tool only" };
  }
  consensus(): number | null {
    if (!this.forecasts.size) return null;
    const vals = [...this.forecasts.values()];
    return round2(vals.reduce((a, b) => a + b, 0) / vals.length);
  }
  resolve(outcomeYes: boolean) {
    this.resolved = outcomeYes;
    const scores = [...this.forecasts.entries()].map(([userId, p]) => ({
      userId, probYes: p,
      brier: round2((p - (outcomeYes ? 1 : 0)) ** 2),
      logScore: round2(Math.log(outcomeYes ? p : 1 - p)),
      karmaEarned: Math.max(0, Math.round((1 - (p - (outcomeYes ? 1 : 0)) ** 2) * 20)),
    })).sort((a, b) => a.brier - b.brier);
    return { outcomeYes, scores, note: "Calibration leaderboard; karma only, no payouts." };
  }
}

export function calibrationReport(history: Array<{ probYes: number; outcomeYes: boolean }>) {
  if (!history.length) return { n: 0, brier: null, verdict: "no forecasts yet" };
  const brier = history.reduce((s, h) => s + (h.probYes - (h.outcomeYes ? 1 : 0)) ** 2, 0) / history.length;
  return {
    n: history.length, brier: round2(brier),
    verdict: brier < 0.1 ? "excellent calibration" : brier < 0.2 ? "good calibration" : brier < 0.25 ? "near coin-flip" : "worse than coin-flip; HOPE coaching suggested",
  };
}

/* ================= Agent economy + treasury policy simulation ================= */

export function agentReputationV2(input: { completed: number; disputed: number; refunded: number; onTimePct: number; auditReceipts: number }) {
  const total = input.completed + input.disputed + input.refunded;
  const base = total ? input.completed / total : 0.5;
  const score = clamp01(base * 0.7 + clamp01(input.onTimePct / 100) * 0.2 + Math.min(0.1, input.auditReceipts * 0.01));
  return { score: round2(score), tier: score >= 0.9 ? "pillar" : score >= 0.7 ? "trusted" : score >= 0.45 ? "building" : "probation", basis: "audited outcomes only, never likes or spending" };
}

export function treasuryPolicySim(input: {
  treasuryCredits: number; inflowCredits: number; reservePct: number;
  charityPct: number; burnPct: number; agentOpsCapCredits: number; requestedSpendCredits: number;
}) {
  const pcts = input.reservePct + input.charityPct + input.burnPct;
  if (pcts > 100) throw new Error("Policy percentages exceed 100.");
  const reserve = Math.floor((input.inflowCredits * input.reservePct) / 100);
  const charity = Math.floor((input.inflowCredits * input.charityPct) / 100);
  const burned = Math.floor((input.inflowCredits * input.burnPct) / 100);
  const available = input.treasuryCredits + input.inflowCredits - reserve - charity - burned;
  const approvedSpend = Math.min(input.requestedSpendCredits, input.agentOpsCapCredits, Math.max(0, available));
  return {
    reserve, charity, burned, availableAfterPolicy: available,
    approvedSpend, requiresHumanApproval: input.requestedSpendCredits > input.agentOpsCapCredits,
    note: "Simulation only; treasury policy cannot move real funds or mint/burn real tokens.",
  };
}

/* ================= ZK-style disclosure, personhood, forward secrecy ================= */

/** Predicate disclosure: prove a band without revealing the raw value. */
export function predicateCommitment(input: { holderSecret: string; predicate: string; satisfied: boolean; context: string }) {
  const nullifier = createHmac("sha256", input.holderSecret).update(`pred:${input.context}`).digest("hex");
  return {
    predicate: input.predicate, satisfied: input.satisfied,
    commitment: sha256(`${nullifier}:${input.predicate}:${input.satisfied}`),
    nullifier, context: input.context,
    note: "Commitment abstraction today; real ZK circuit is a phased roadmap item. Raw value never disclosed.",
  };
}

export function personhoodTier(input: { challengePassed: boolean; vouches: number; accountAgeDays: number; duplicateSignals: number }) {
  const score = (input.challengePassed ? 40 : 0) + Math.min(30, input.vouches * 10) + Math.min(20, Math.floor(input.accountAgeDays / 30) * 5) - input.duplicateSignals * 25;
  return {
    score: Math.max(0, score),
    tier: score >= 80 ? "verified-human" : score >= 50 ? "likely-human" : score >= 25 ? "new" : "restricted",
    governmentId: "never required",
  };
}

/** Hash-ratchet forward secrecy demo: old keys cannot decrypt new messages. */
export class ForwardSecretRatchet {
  private chainKey: string;
  private step = 0;
  constructor(sharedSecret: string) { this.chainKey = sha256(`fs:${sharedSecret}`); }
  nextMessageKey(): { step: number; keyFingerprint: string } {
    const messageKey = createHmac("sha256", this.chainKey).update(`msg:${this.step}`).digest("hex");
    this.chainKey = createHmac("sha256", this.chainKey).update("ratchet").digest("hex"); // old chain key discarded
    return { step: this.step++, keyFingerprint: messageKey.slice(0, 16) };
  }
  note() { return "Each message uses a fresh key; compromising today's key does not expose yesterday's messages. Production uses audited Signal-style protocol."; }
}

/* ================= Twin, dream studio, living map depth ================= */

export function twinGroupScheduling(twins: Array<{ userId: string; busyHours: number[]; consent: boolean }>, candidateHours: number[]) {
  const blocked = twins.filter((t) => !t.consent).map((t) => t.userId);
  const viable = candidateHours.filter((h) => twins.every((t) => !t.busyHours.includes(h)));
  return {
    viableHours: blocked.length ? [] : viable,
    blockedByConsent: blocked,
    requiresHumanApproval: true,
    disclosure: "HOPEs negotiate labeled; humans approve; busy hours never shared raw.",
  };
}

export function dreamStudioPipeline(input: { kind: "app" | "course" | "game" | "business"; description: string; creatorApprovedDraft: boolean }) {
  return {
    kind: input.kind,
    stages: ["clarify", "agent draft (labeled)", "creator review", "safety review", "shop listing in simulated credits"],
    currentStage: input.creatorApprovedDraft ? "safety review" : "creator review",
    ownership: "Creator owns it; agents claim no IP; revenue split transparent.",
  };
}

export function livingMapQuest(input: { pinsVisited: number; pinsTotal: number; charityPins: number }) {
  const pct = input.pinsTotal ? Math.round((input.pinsVisited / input.pinsTotal) * 100) : 0;
  return {
    completionPct: pct, karmaEarned: input.pinsVisited * 5 + input.charityPins * 10,
    note: "Fayetteville first; exact live location never broadcast; check-in by personhood.",
  };
}

/* ================= Verifiable rarity + provably fair earned mechanics ================= */

export function verifiableRarity(input: { collectibleId: string; totalSupply: number; claimed: number; traitCounts: Record<string, number> }) {
  if (input.claimed > input.totalSupply) throw new Error("Claimed cannot exceed supply.");
  const traits = Object.entries(input.traitCounts).map(([trait, count]) => ({
    trait, count, rarityPct: input.totalSupply ? round2((count / input.totalSupply) * 100) : 0,
  })).sort((a, b) => a.rarityPct - b.rarityPct);
  return {
    collectibleId: input.collectibleId,
    supplyProof: sha256(`supply:${input.collectibleId}:${input.totalSupply}`),
    remaining: input.totalSupply - input.claimed,
    traits,
    acquisition: "earned through skill/quests or bought as a known cosmetic in the shop — never loot boxes, never chance packs",
  };
}

/**
 * Provably fair EARNED drop: commit-reveal seed, transparent odds that
 * sum to 1, outcome verifiable by anyone. Earned only — cannot be
 * purchased, staked, or cashed out. This is transparency engineering,
 * not gambling.
 */
export function provablyFairCommit(serverSeed: string) {
  return { commitment: sha256(`pf:${serverSeed}`), note: "Commitment published before the earned drop window opens." };
}

export function provablyFairOutcome(input: {
  serverSeed: string; userId: string; nonce: number;
  odds: Array<{ prize: string; probability: number }>;
}) {
  const total = input.odds.reduce((s, o) => s + o.probability, 0);
  if (Math.abs(total - 1) > 1e-9) throw new Error("Odds must sum to exactly 1 (transparent odds).");
  const roll = parseInt(sha256(`${input.serverSeed}:${input.userId}:${input.nonce}`).slice(0, 8), 16) / 0xffffffff;
  let acc = 0;
  for (const o of input.odds) { acc += o.probability; if (roll < acc) return { prize: o.prize, roll: round2(roll), odds: input.odds, earnedOnly: true, cashOut: "never" }; }
  return { prize: input.odds[input.odds.length - 1]!.prize, roll: round2(roll), odds: input.odds, earnedOnly: true, cashOut: "never" };
}

export function verifyProvablyFair(input: { serverSeed: string; commitment: string }) {
  const actual = sha256(`pf:${input.serverSeed}`);
  return actual.length === input.commitment.length && timingSafeEqual(Buffer.from(actual), Buffer.from(input.commitment));
}
