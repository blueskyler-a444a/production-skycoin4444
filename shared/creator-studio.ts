import { SKY444T_TOKEN } from "./sky444t-treasury";

export const CREATOR_STUDIO_SOURCES = [
  "universal-tips",
  "vip-clubs",
  "wishlist-gifts",
  "date-raffles",
  "bounties",
] as const;

export type CreatorStudioSource = (typeof CREATOR_STUDIO_SOURCES)[number];

export type CreatorLedgerRow = {
  id: string;
  source: CreatorStudioSource;
  amount: number;
  charityAmount: number;
  counterpartyId: number | null;
  counterpartyName: string;
  note: string;
  createdAt: string;
};

export type CreatorStudioSettings = {
  tipGoalSky444t: number;
  vipClubEnabled: boolean;
  vipClubPriceSky444t: number;
  impactCardNote: string;
};

export const DEFAULT_CREATOR_STUDIO_SETTINGS: CreatorStudioSettings = {
  tipGoalSky444t: 100,
  vipClubEnabled: false,
  vipClubPriceSky444t: 50,
  impactCardNote: "Thanks for backing this studio. Charity figures are modeled SKY444T impact.",
};

export const CREATOR_STUDIO_DISCLAIMER =
  `${SKY444T_TOKEN.disclaimer} Creator Studio totals are sandbox ledger sums across tips, VIP clubs, wishlist gifts, date raffles, and bounties. Charity raised by your audience is modeled impact, not a verified cash disbursement.`;

export function emptyStudioTotals() {
  return {
    "universal-tips": 0,
    "vip-clubs": 0,
    "wishlist-gifts": 0,
    "date-raffles": 0,
    bounties: 0,
    totalEarned: 0,
    charityRaised: 0,
  };
}

export function aggregateCreatorLedger(rows: CreatorLedgerRow[]) {
  const totals = emptyStudioTotals();
  const supporters = new Map<number, { userId: number; name: string; amount: number; gifts: number }>();
  for (const row of rows) {
    totals[row.source] += row.amount;
    totals.totalEarned += row.amount;
    totals.charityRaised += row.charityAmount;
    if (row.counterpartyId) {
      const current = supporters.get(row.counterpartyId) ?? {
        userId: row.counterpartyId,
        name: row.counterpartyName,
        amount: 0,
        gifts: 0,
      };
      current.amount += row.amount;
      current.gifts += 1;
      supporters.set(row.counterpartyId, current);
    }
  }
  const topSupporters = [...supporters.values()].sort((a, b) => b.amount - a.amount || b.gifts - a.gifts).slice(0, 8);
  return { totals, topSupporters };
}

export function creatorLedgerCsv(rows: CreatorLedgerRow[]): string {
  const header = "createdAt,source,amountSky444t,charitySky444t,counterparty,note";
  const lines = rows.map((row) => [
    row.createdAt,
    row.source,
    String(row.amount),
    String(row.charityAmount),
    csvEscape(row.counterpartyName),
    csvEscape(row.note),
  ].join(","));
  return [header, ...lines].join("\n");
}

function csvEscape(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export function tipGoalProgress(earned: number, goal: number) {
  const safeGoal = Math.max(1, Math.floor(goal) || 1);
  const current = Math.max(0, Math.floor(earned));
  return {
    goal: safeGoal,
    earned: current,
    remaining: Math.max(0, safeGoal - current),
    pct: Math.min(100, Math.round((current / safeGoal) * 100)),
  };
}
