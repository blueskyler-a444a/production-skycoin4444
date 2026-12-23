import { SKY444T_TOKEN } from "./sky444t-treasury";

export const GUEST_SANDBOX_MAX_SPINS = 3;
export const GUEST_WELCOME_BONUS_SKY444T = 50;
export const GUEST_SANDBOX_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const GUEST_SANDBOX_STORAGE_KEY = "skycoin4444.guest.sandbox";
export const GUEST_CLAIM_QUERY = "claimGuestBonus";

export const GUEST_SANDBOX_DISCLAIMER =
  `${SKY444T_TOKEN.disclaimer} Guest demo spins are sandbox previews. Pending winnings stay virtual until a PGP account claims the one-time welcome credit.`;

export type GuestSpinSymbol = "cherry" | "lemon" | "star" | "charity" | "jackpot";

export const GUEST_SPIN_TABLE: Array<{
  symbol: GuestSpinSymbol;
  label: string;
  weight: number;
  pendingSky444t: number;
  charityPoints: number;
}> = [
  { symbol: "cherry", label: "Cherry pulse", weight: 34, pendingSky444t: 8, charityPoints: 2 },
  { symbol: "lemon", label: "Lemon spark", weight: 28, pendingSky444t: 10, charityPoints: 3 },
  { symbol: "star", label: "Neon star", weight: 20, pendingSky444t: 14, charityPoints: 4 },
  { symbol: "charity", label: "Charity heart", weight: 12, pendingSky444t: 18, charityPoints: 8 },
  { symbol: "jackpot", label: "Sky jackpot", weight: 6, pendingSky444t: 24, charityPoints: 12 },
];

export function pickGuestSpin(roll: number) {
  const total = GUEST_SPIN_TABLE.reduce((sum, row) => sum + row.weight, 0);
  let cursor = ((roll % total) + total) % total;
  for (const row of GUEST_SPIN_TABLE) {
    if (cursor < row.weight) return row;
    cursor -= row.weight;
  }
  return GUEST_SPIN_TABLE[0];
}

export function capGuestPending(amount: number) {
  if (!Number.isFinite(amount) || amount < 0) return 0;
  return Math.min(GUEST_WELCOME_BONUS_SKY444T, Math.floor(amount));
}
