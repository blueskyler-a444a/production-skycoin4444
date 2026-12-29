/** Pure Sprint 81 arcade math. Digest-in, outcome-out so clients can verify after seed reveal. */

export const ARCADE_CHARITY_BPS = 1000; // 10% of every round pool
export const COINFLIP_WINNER_BPS = 8500;
export const COINFLIP_CHARITY_BPS = 1000;
export const COINFLIP_PLATFORM_BPS = 500;
export const CRASH_GROWTH_PER_SEC = 0.06;
export const ARCADE_MIN_WAGER = 1;
export const ARCADE_MAX_WAGER = 500;

export const MSG2_REACTIONS = ["🔥", "😂", "💎", "🫶", "🚀"] as const;
export type Msg2Reaction = (typeof MSG2_REACTIONS)[number];

export const PLINKO_RISKS = ["low", "medium", "high"] as const;
export type PlinkoRisk = (typeof PLINKO_RISKS)[number];

export const PLINKO_ROWS: Record<PlinkoRisk, number> = {
  low: 8,
  medium: 12,
  high: 16,
};

export const PLINKO_ROW_OPTIONS = [8, 12, 16] as const;
export type PlinkoRows = (typeof PLINKO_ROW_OPTIONS)[number];

/** Bucket multipliers. Length is rows+1. High risk includes 44x edges. */
export const PLINKO_BUCKETS: Record<PlinkoRisk, number[]> = {
  low: [5.6, 2.1, 1.1, 1, 0.5, 1, 1.1, 2.1, 5.6],
  medium: [13, 3, 1.3, 0.7, 0.4, 0.2, 0.2, 0.2, 0.4, 0.7, 1.3, 3, 13],
  high: [44, 8, 3, 1.5, 0.3, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.3, 1.5, 3, 8, 44],
};

const PLINKO_PAYOUTS: Record<PlinkoRisk, Record<PlinkoRows, number[]>> = {
  low: {
    8: PLINKO_BUCKETS.low,
    12: [8, 3, 1.6, 1.2, 1.1, 1, 0.5, 1, 1.1, 1.2, 1.6, 3, 8],
    16: [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, 0.5, 1, 1.1, 1.2, 1.4, 1.4, 2, 9, 16],
  },
  medium: {
    8: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
    12: PLINKO_BUCKETS.medium,
    16: [24, 8, 3, 1.5, 1.1, 0.7, 0.5, 0.3, 0.3, 0.3, 0.5, 0.7, 1.1, 1.5, 3, 8, 24],
  },
  high: {
    8: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29],
    12: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
    16: PLINKO_BUCKETS.high,
  },
};

export function isMsg2Reaction(value: string): value is Msg2Reaction {
  return (MSG2_REACTIONS as readonly string[]).includes(value);
}

export function isPlinkoRisk(value: string): value is PlinkoRisk {
  return (PLINKO_RISKS as readonly string[]).includes(value);
}

export function isPlinkoRows(value: number): value is PlinkoRows {
  return (PLINKO_ROW_OPTIONS as readonly number[]).includes(value);
}

export function plinkoBuckets(risk: PlinkoRisk, rows: PlinkoRows = PLINKO_ROWS[risk] as PlinkoRows) {
  return PLINKO_PAYOUTS[risk][rows];
}

export function digestToRoll(digest: string) {
  return Number.parseInt(digest.slice(0, 8), 16) >>> 0;
}

export function crashPointFromDigest(digest: string) {
  const slice = digest.slice(0, 13);
  const h = Number.parseInt(slice, 16);
  const e = 2 ** 52;
  if (!Number.isFinite(h) || h <= 0) return 1;
  if (h % 33 === 0) return 1;
  const raw = Math.floor((100 * e - h) / (e - h)) / 100;
  return Math.max(1, Math.min(1000, raw));
}

export function crashMultiplierAt(elapsedMs: number) {
  const seconds = Math.max(0, elapsedMs) / 1000;
  const value = Math.exp(CRASH_GROWTH_PER_SEC * seconds);
  return Math.max(1, Math.floor(value * 100) / 100);
}

export function crashElapsedMsForMultiplier(multiplier: number) {
  const clamped = Math.max(1, multiplier);
  return Math.ceil((Math.log(clamped) / CRASH_GROWTH_PER_SEC) * 1000);
}

export function plinkoPathFromDigest(digest: string, risk: PlinkoRisk, rows?: number) {
  const safeRows: PlinkoRows = rows != null && isPlinkoRows(rows) ? rows : (PLINKO_ROWS[risk] as PlinkoRows);
  const bits: Array<0 | 1> = [];
  for (let i = 0; i < safeRows; i += 1) {
    const nibble = Number.parseInt(digest[(i + 8) % digest.length] ?? "0", 16);
    bits.push((nibble + i) % 2 === 0 ? 0 : 1);
  }
  const bucket = bits.reduce<number>((sum, bit) => sum + bit, 0);
  const multiplier = plinkoBuckets(risk, safeRows)[bucket] ?? 0.2;
  return { rows: safeRows, bits, bucket, multiplier };
}

export function coinflipFromDigest(digest: string): "heads" | "tails" {
  return digestToRoll(digest) % 2 === 0 ? "heads" : "tails";
}

export function splitArcadePool(pool: number) {
  if (!Number.isInteger(pool) || pool < 1) {
    throw new Error("Arcade pool must be a positive whole SKY444T amount.");
  }
  const charity = Math.max(1, Math.floor((pool * ARCADE_CHARITY_BPS) / 10_000));
  const remainder = Math.max(0, pool - charity);
  return { pool, charity, remainder };
}

export function splitCoinflipPot(pot: number) {
  if (!Number.isInteger(pot) || pot < 2) {
    throw new Error("Coinflip pot must be at least 2 SKY444T.");
  }
  let charity = Math.floor((pot * COINFLIP_CHARITY_BPS) / 10_000);
  let platform = Math.floor((pot * COINFLIP_PLATFORM_BPS) / 10_000);
  let winner = pot - charity - platform;
  if (charity < 1 && pot >= 10) charity = 1;
  if (platform < 1 && pot >= 20) platform = 1;
  winner = pot - charity - platform;
  if (winner < 0) {
    winner = 0;
    charity = Math.min(charity, pot);
    platform = pot - charity;
  }
  return { pot, winner, charity, platform };
}

export function crashPayout(playableStake: number, cashoutMultiplier: number) {
  if (cashoutMultiplier < 1) return 0;
  return Math.max(0, Math.floor(playableStake * cashoutMultiplier));
}

export function plinkoPayout(playableStake: number, multiplier: number) {
  return Math.max(0, Math.floor(playableStake * multiplier));
}

export function triviaScore(input: { correct: number; streak: number; remainingMs: number }) {
  const base = input.correct * 100;
  const streakBonus = Math.max(0, input.streak - 1) * 25;
  const timeBonus = Math.max(0, Math.floor(input.remainingMs / 1000));
  return base + streakBonus + timeBonus;
}

export function triviaPayout(score: number) {
  if (score < 100) return { sky444t: 0, charityXp: 2 };
  if (score < 300) return { sky444t: 2, charityXp: 6 };
  if (score < 500) return { sky444t: 4, charityXp: 10 };
  return { sky444t: 8, charityXp: 16 };
}

export function referralInviteUrl(origin: string, handle: string) {
  const cleanOrigin = origin.replace(/\/$/, "");
  const cleanHandle = handle.trim().replace(/^@/, "").slice(0, 50) || "sky";
  return `${cleanOrigin}/signup?ref=${encodeURIComponent(cleanHandle)}`;
}

export function shareCopyForWin(input: { multiplier: number; charity: number }) {
  return `I just hit ${input.multiplier.toFixed(1)}x on SkyCrash & funded ${input.charity} SKY444T to charity!`;
}

export function shareCopyForCertificate(trackTitle: string) {
  return `Certified in ${trackTitle} on Sky School — earn SKY444T while learning`;
}

export function shareCopyForCharity(total: number) {
  return `My games & tips have raised ${total} SKY444T for charity`;
}

export function certificateVerificationHash(input: {
  userId: number;
  trackId: string;
  completedAt: string;
  badgeTier: string;
}) {
  const payload = `${input.userId}:${input.trackId}:${input.completedAt}:${input.badgeTier}:sky-school-lte`;
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, "0");
  return `lte_${hex}${payload.length.toString(16).padStart(4, "0")}`;
}
