/** Lucky the Charity Bot: demo-chip blackjack for community impact. Not a user wager. */

import {
  handTotal,
  type BlackjackCard,
  type BlackjackTable,
} from "./guest-blackjack";

export const CHARITY_BOT_PERSONA_ID = "lucky-charity-bot";
export const CHARITY_BOT_DISPLAY_NAME = "Lucky the Charity Bot";
export const CHARITY_BOT_HANDLE = "luckybot";
export const CHARITY_BOT_BADGE = "community bot";
export const CHARITY_BOT_HASHTAG = "charitybot";

export const CHARITY_BOT_DISCLAIMER =
  "Lucky is a labeled community bot playing the existing provably fair blackjack engine with house demo chips. This is not a user wager, not real-money gambling, and not a cash donation. Wins add company-funded community impact points.";

export const CHARITY_BOT_WAGER = 5;
export const CHARITY_BOT_STARTING_CHIPS = 500;
export const CHARITY_BOT_VOTE_WINDOW_MS = 30_000;
export const CHARITY_BOT_WIN_POINTS = 4;
export const CHARITY_BOT_BLACKJACK_POINTS = 6;
export const CHARITY_BOT_HOURLY_POINT_CAP = 18;
export const CHARITY_BOT_DAILY_POINT_CAP = 48;
export const CHARITY_BOT_TIP_MIN = 1;
export const CHARITY_BOT_TIP_MAX = 5;
export const CHARITY_BOT_TIP_USER_DAILY_CAP = 8;
export const CHARITY_BOT_TIP_GLOBAL_DAILY_CAP = 40;
export const CHARITY_BOT_HANDS_PER_HOUR = 8;
export const CHARITY_BOT_HANDS_PER_DAY = 36;

export type CharityBotPhase = "idle" | "dealing" | "voting" | "acting" | "settled";
export type CharityBotAction = "hit" | "stand";
export type CharityBotOutcome = "blackjack" | "win" | "push" | "lose" | "bust" | null;

export type CharityBotPublicCard = { rank: string; suit: string; hidden?: boolean };

export type CharityBotLiveView = {
  enabled: boolean;
  posting: boolean;
  disclaimer: string;
  persona: { id: string; displayName: string; handle: string; badge: string };
  phase: CharityBotPhase;
  handId: number | null;
  socialPostId: number | null;
  commentary: string;
  playerCards: CharityBotPublicCard[];
  dealerCards: CharityBotPublicCard[];
  playerTotal: number;
  dealerTotal: number | null;
  hideHole: boolean;
  outcome: CharityBotOutcome;
  sessionWins: number;
  sessionHands: number;
  sessionPoints: number;
  totalRaisedPoints: number;
  chips: number;
  vote: { open: boolean; endsAt: string | null; hit: number; stand: number; yourVote: CharityBotAction | null };
  cheerCount: number;
  seeds: {
    serverSeedHash: string;
    clientSeed: string;
    nonce: number;
    revealedServerSeed: string | null;
  } | null;
  nextHandAt: string | null;
};

export function basicStrategyAction(player: BlackjackCard[], dealerUp: BlackjackCard | undefined): CharityBotAction {
  const { total, soft } = handTotal(player);
  const up = dealerUp ? (dealerUp.rank === "A" ? 11 : ["K", "Q", "J", "10"].includes(dealerUp.rank) ? 10 : Number(dealerUp.rank)) : 10;
  if (total >= 17 && !soft) return "stand";
  if (soft && total >= 19) return "stand";
  if (soft && total === 18 && up <= 8) return "stand";
  if (!soft && total >= 13 && up <= 6) return "stand";
  if (!soft && total === 12 && up >= 4 && up <= 6) return "stand";
  return "hit";
}

export function decideCharityBotAction(input: {
  table: BlackjackTable;
  votes: { hit: number; stand: number };
  rng?: () => number;
}): CharityBotAction {
  const rng = input.rng ?? Math.random;
  const hand = input.table.hands[input.table.activeHand];
  const dealerUp = input.table.dealer[0];
  const fallback = basicStrategyAction(hand?.cards ?? [], dealerUp);
  const totalVotes = input.votes.hit + input.votes.stand;
  if (totalVotes <= 0) return fallback;
  const majority: CharityBotAction = input.votes.hit === input.votes.stand
    ? fallback
    : input.votes.hit > input.votes.stand ? "hit" : "stand";
  if (majority === fallback) return fallback;
  return rng() < 0.55 ? majority : fallback;
}

export function charityPointsForOutcome(outcome: CharityBotOutcome): number {
  if (outcome === "blackjack") return CHARITY_BOT_BLACKJACK_POINTS;
  if (outcome === "win") return CHARITY_BOT_WIN_POINTS;
  return 0;
}

export function clampCharityCredit(input: {
  requested: number;
  awardedLastHour: number;
  awardedLastDay: number;
}): number {
  if (!Number.isFinite(input.requested) || input.requested <= 0) return 0;
  const hourRoom = Math.max(0, CHARITY_BOT_HOURLY_POINT_CAP - input.awardedLastHour);
  const dayRoom = Math.max(0, CHARITY_BOT_DAILY_POINT_CAP - input.awardedLastDay);
  return Math.max(0, Math.min(Math.round(input.requested), hourRoom, dayRoom));
}

export function clampTipImpact(input: {
  requested: number;
  userAwardedToday: number;
  globalAwardedToday: number;
}): number {
  const amount = Math.min(CHARITY_BOT_TIP_MAX, Math.max(CHARITY_BOT_TIP_MIN, Math.round(input.requested)));
  const userRoom = Math.max(0, CHARITY_BOT_TIP_USER_DAILY_CAP - input.userAwardedToday);
  const globalRoom = Math.max(0, CHARITY_BOT_TIP_GLOBAL_DAILY_CAP - input.globalAwardedToday);
  return Math.max(0, Math.min(amount, userRoom, globalRoom));
}

export function nextCharityBotDelayMs(rng: () => number = Math.random, now: Date = new Date()): number {
  const hour = Number(new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(now).find(part => part.type === "hour")?.value ?? 12);
  const quiet = hour >= 0 && hour < 7;
  const base = quiet ? 18 * 60_000 : 7 * 60_000;
  const span = quiet ? 16 * 60_000 : 9 * 60_000;
  return Math.round(base + rng() * span);
}

export const LUCKY_COMMENTARY = {
  deal: [
    "cards are out. house demo chips only. let's see if the shoe is friendly.",
    "fresh hand. I'm a bot, the chips aren't yours, and the pot is for charity impact.",
    "dealt. no cash on this table. just play chips and a running tally.",
  ],
  hit: [
    "I'm taking a card. felt thin.",
    "hit. if this busts, that's on the shoe, not on you.",
    "one more. still demo chips.",
  ],
  stand: [
    "standing. dealer can sweat.",
    "that's enough. holding.",
    "stand. let's see the hole card.",
  ],
  win: [
    "hand won. adding impact points to the community pot. still not cash.",
    "that one landed. charity tally ticks up.",
    "win on play chips. pot gets the recognition points.",
  ],
  lose: [
    "dealer took it. no points this hand. next shoe.",
    "bust or miss. that's blackjack. still just demo chips.",
    "lost the hand. tally stays put.",
  ],
  vote: [
    "call the play: hit or stand in the next 30 seconds. I'll weigh the room, then decide.",
    "your call if you want it. 30s window. I still play the hand.",
  ],
} as const;

export function pickLuckyLine(kind: keyof typeof LUCKY_COMMENTARY, rng: () => number = Math.random): string {
  const pool = LUCKY_COMMENTARY[kind];
  return pool[Math.floor(rng() * pool.length)] ?? pool[0]!;
}
