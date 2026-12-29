import { GUEST_ARCADE_CATALOG } from "./guest-play";
import { SLOT_CHARITY_SHARE_BPS } from "./guest-slots";

export const CASINO_TOURNAMENT_BUY_IN = 20;
export const CASINO_TOURNAMENT_BADGES = [
  { id: "tournament-gold", title: "Daily Gold", place: 1 },
  { id: "tournament-silver", title: "Daily Silver", place: 2 },
  { id: "tournament-bronze", title: "Daily Bronze", place: 3 },
] as const;

export const CRYPTO_ORIGINALS_CATALOG = [
  { id: "crash", title: "SkyCrash", href: "/game/crash", blurb: "Ride the rocket and cash out before it flies away." },
  { id: "plinko", title: "Neon Plinko", href: "/game/plinko", blurb: "Drop a ball through pegs into multiplier buckets." },
  { id: "dice", title: "Dice", href: "/game/dice", blurb: "Call over or under with a one-tap roll." },
  { id: "coinflip", title: "Coin Flip", href: "/game/coinflip", blurb: "Heads or tails, instant reveal." },
  { id: "mines", title: "Mines", href: "/game/mines", blurb: "Clear gems and cash out before a mine." },
  { id: "limbo", title: "Limbo", href: "/game/limbo", blurb: "Beat the target multiplier." },
  { id: "hilo", title: "Hi-Lo", href: "/game/hilo", blurb: "Call higher or lower and ride the streak." },
  { id: "keno", title: "Keno", href: "/game/keno", blurb: "Pick numbers and match the draw." },
  { id: "towers", title: "Dragon Tower", href: "/game/towers", blurb: "Climb rows and cash out before a trap." },
  { id: "wheel", title: "Multiplier Wheel", href: "/game/wheel", blurb: "Spin a risk wheel for demo multipliers." },
  { id: "diamonds", title: "Diamonds", href: "/game/diamonds", blurb: "Match gem colors on a five-stone draw." },
] as const;

export const CASINO_LOBBY_CATALOG = [
  { id: "blackjack", title: "Blackjack", href: "/game/blackjack", blurb: "Felt table, 3:2 blackjack, Hit Stand Double Split.", featured: true, table: true },
  { id: "roulette", title: "European Roulette", href: "/game/roulette", blurb: "Animated wheel with inside and outside chip bets.", featured: true, table: true },
  { id: "video-poker", title: "Jacks or Better", href: "/game/video-poker", blurb: "Hold, draw, paytable, and double-or-nothing.", featured: false, table: true },
  { id: "slots", title: "Casino Slots", href: "/game/slots", blurb: "3-reel and 5-reel skins with a demo charity pot.", featured: false, table: true },
  ...CRYPTO_ORIGINALS_CATALOG.map((game) => ({ ...game, featured: false, table: false })),
  ...GUEST_ARCADE_CATALOG.filter((game) => game.id === "daily-wheel").map((game) => ({ ...game, table: false })),
  ...GUEST_ARCADE_CATALOG.filter((game) => game.id.startsWith("doge-") || game.id.startsWith("trump-")).map((game) => ({ ...game, featured: false, table: false })),
] as const;

export const CASINO_CHARITY_NOTE =
  `Slots model a ${SLOT_CHARITY_SHARE_BPS / 100}% charity share of demo wagers. The progressive pot and charity share are demo counters with $0 cash value and do not create a real donation or cash prize.`;

export type CasinoTournamentEntry = {
  day: string;
  buyIn: number;
  score: number;
  joinedAt: string;
  awardedBadge: string | null;
};

export type CasinoTablesState = {
  videoPoker?: unknown;
  videoPokerSeeds?: { serverSeed: string; serverSeedHash: string; clientSeed: string; nonce: number } | null;
  rouletteHistory?: Array<{ number: number; color: string; createdAt: string }>;
  tournament?: CasinoTournamentEntry | null;
  mines?: unknown;
  hilo?: unknown;
  towers?: unknown;
};

export function tournamentDayStamp(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function tournamentEndsAt(day = tournamentDayStamp()) {
  return new Date(`${day}T23:59:59.999Z`).toISOString();
}

export function badgeForPlace(place: number) {
  return CASINO_TOURNAMENT_BADGES.find((badge) => badge.place === place)?.id ?? null;
}
