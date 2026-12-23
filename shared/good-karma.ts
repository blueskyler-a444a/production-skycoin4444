import { SKY444T_TOKEN } from "./sky444t-treasury";

export const GOOD_KARMA_DISCLAIMER =
  `${SKY444T_TOKEN.disclaimer} Mistake Jar drops, Round-Up extras, Good Deed rewards, and weekly cause votes move in-app SKY444T utility credits on the sandbox ledger. Modeled meals, mentorship hours, and clean-water days are illustrations, not verified real-world disbursements. Campaign donations stay disconnected until payment review.`;

export const MISTAKE_JAR_AMOUNTS = [1, 5, 25, 100] as const;
export type MistakeJarAmount = (typeof MISTAKE_JAR_AMOUNTS)[number];

export const ROUND_UP_PREFERENCES = ["off", "plus10", "plus25"] as const;
export type RoundUpPreference = (typeof ROUND_UP_PREFERENCES)[number];

export const ROUND_UP_BPS: Record<RoundUpPreference, number> = {
  off: 0,
  plus10: 1000,
  plus25: 2500,
};

export const COMMUNITY_CAUSES = [
  { id: "youth-mental-health", name: "Youth Mental Health", unit: "modeled mentorship hours", perSky444t: 0.08 },
  { id: "clean-water", name: "Clean Water", unit: "modeled clean water days", perSky444t: 0.4 },
  { id: "local-food-banks", name: "Local Food Banks", unit: "modeled meals funded", perSky444t: 0.5 },
  { id: "animal-rescue", name: "Animal Rescue", unit: "modeled shelter care days", perSky444t: 0.25 },
  { id: "tech-education", name: "Tech Education for Kids", unit: "modeled lesson hours", perSky444t: 0.12 },
] as const;

export type CommunityCauseId = (typeof COMMUNITY_CAUSES)[number]["id"];

export const REDEMPTION_RANKS = [
  { id: "turning-it-around", label: "Turning It Around", minKarma: 0 },
  { id: "second-chance", label: "Second Chance", minKarma: 40 },
  { id: "kindness-builder", label: "Kindness Builder", minKarma: 150 },
  { id: "community-pillar", label: "Community Pillar", minKarma: 400 },
  { id: "guardian-4444", label: "4444 Guardian", minKarma: 1000 },
] as const;

export type RedemptionRankId = (typeof REDEMPTION_RANKS)[number]["id"];

export const STARTER_GOOD_DEEDS = [
  { slug: "buy-stranger-coffee", title: "Buy a stranger coffee", summary: "A small kindness with no strings attached." },
  { slug: "clean-park-bench", title: "Clean a park bench", summary: "Leave a public spot better than you found it." },
  { slug: "call-your-grandma", title: "Call your grandma", summary: "A check-in counts. Presence is a good deed." },
  { slug: "help-new-coder", title: "Help a new coder on Sky School", summary: "Answer one stuck question with patience." },
] as const;

export const GOOD_DEED_COMPLETE_KARMA = 25;
export const GOOD_DEED_COMPLETE_SKY444T = 5;
export const GOOD_DEED_UPVOTE_KARMA = 2;
export const CHEER_KARMA = 1;
export const ROUND_UP_ENABLE_KARMA = 8;

const ILLEGAL_PATTERNS = [
  /\b(csam|child\s*porn|child\s*sex)\b/i,
  /\b(sell|buy|ship)\s+(fentanyl|heroin|cocaine|meth)\b/i,
  /\b(hitman|murder\s+for\s+hire)\b/i,
];

const DOXXING_PATTERNS = [
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
  /\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/,
  /\b\d{3}-\d{2}-\d{4}\b/,
  /\b\d{1,5}\s+[A-Za-z0-9.'-]+\s+(street|st|avenue|ave|road|rd|blvd|lane|ln|drive|dr)\b/i,
];

export function isMistakeJarAmount(value: number): value is MistakeJarAmount {
  return (MISTAKE_JAR_AMOUNTS as readonly number[]).includes(value);
}

export function isRoundUpPreference(value: string): value is RoundUpPreference {
  return (ROUND_UP_PREFERENCES as readonly string[]).includes(value);
}

export function isCommunityCauseId(value: string): value is CommunityCauseId {
  return COMMUNITY_CAUSES.some((cause) => cause.id === value);
}

export function isoWeekKey(date = new Date()): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((utc.getTime() - yearStart.getTime()) / 86_400_000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function redemptionRankFor(karmaScore: number) {
  const score = Math.max(0, Math.floor(karmaScore));
  let current: (typeof REDEMPTION_RANKS)[number] = REDEMPTION_RANKS[0];
  for (const rank of REDEMPTION_RANKS) {
    if (score >= rank.minKarma) current = rank;
  }
  const index = REDEMPTION_RANKS.findIndex((rank) => rank.id === current.id);
  const next = REDEMPTION_RANKS[index + 1] ?? null;
  const span = next ? next.minKarma - current.minKarma : 1;
  const gained = next ? score - current.minKarma : span;
  const progress = next ? Math.min(100, Math.round((gained / span) * 100)) : 100;
  return {
    rank: current,
    nextRank: next,
    karmaScore: score,
    progress,
    remaining: next ? Math.max(0, next.minKarma - score) : 0,
  };
}

export function roundUpExtra(amount: number, preference: RoundUpPreference): number {
  if (!Number.isInteger(amount) || amount < 1) return 0;
  const bps = ROUND_UP_BPS[preference] ?? 0;
  if (bps <= 0) return 0;
  return Math.max(1, Math.ceil((amount * bps) / 10_000));
}

export function karmaForCharitySpend(amount: number, roundUpEnabled: boolean): number {
  const base = Math.max(1, Math.floor(amount));
  return roundUpEnabled ? base * 2 : base;
}

export function modeledImpact(causeId: CommunityCauseId, sky444t: number) {
  const cause = COMMUNITY_CAUSES.find((item) => item.id === causeId) ?? COMMUNITY_CAUSES[0];
  const units = Math.round(Math.max(0, sky444t) * cause.perSky444t * 10) / 10;
  return { causeId: cause.id, name: cause.name, unit: cause.unit, units, sky444t: Math.max(0, sky444t) };
}

export function modeledImpactBundle(sky444t: number) {
  return {
    mealsFunded: modeledImpact("local-food-banks", sky444t).units,
    youthMentorshipHours: modeledImpact("youth-mental-health", sky444t).units,
    cleanWaterDays: modeledImpact("clean-water", sky444t).units,
    animalCareDays: modeledImpact("animal-rescue", sky444t).units,
    techLessonHours: modeledImpact("tech-education", sky444t).units,
  };
}

export function stripConfessionMarkup(input: string): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/javascript:/gi, "")
    .replace(/on\w+\s*=/gi, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .trim();
}

export function moderateConfession(raw: string | null | undefined): { ok: true; text: string } | { ok: false; message: string } {
  const source = (raw ?? "").slice(0, 280);
  if (!source.trim()) return { ok: true, text: "" };
  if (ILLEGAL_PATTERNS.some((pattern) => pattern.test(source))) {
    return { ok: false, message: "That note was blocked by community safety rules." };
  }
  if (DOXXING_PATTERNS.some((pattern) => pattern.test(source))) {
    return { ok: false, message: "Notes cannot include emails, phone numbers, addresses, or other personal identifiers." };
  }
  return { ok: true, text: stripConfessionMarkup(source).slice(0, 280) };
}

export function tallyCauseVotes(
  votes: Array<{ causeId: string; weight: number }>,
  poolSky444t: number,
) {
  const totals = Object.fromEntries(COMMUNITY_CAUSES.map((cause) => [cause.id, 0])) as Record<CommunityCauseId, number>;
  let weightSum = 0;
  for (const vote of votes) {
    if (!isCommunityCauseId(vote.causeId)) continue;
    const weight = Math.max(1, Math.floor(vote.weight));
    totals[vote.causeId] += weight;
    weightSum += weight;
  }
  return COMMUNITY_CAUSES.map((cause) => {
    const weight = totals[cause.id];
    const percent = weightSum > 0 ? Math.round((weight / weightSum) * 1000) / 10 : 20;
    const allocated = weightSum > 0 ? Math.round((poolSky444t * weight) / weightSum) : Math.round(poolSky444t / COMMUNITY_CAUSES.length);
    return {
      ...cause,
      causeId: cause.id,
      weight,
      percent,
      allocatedSky444t: allocated,
      impact: modeledImpact(cause.id, allocated),
    };
  });
}
