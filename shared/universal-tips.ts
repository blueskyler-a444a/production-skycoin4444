import { SKY444T_TOKEN } from "./sky444t-treasury";

export const TIP_QUICK_AMOUNTS = [1, 5, 10, 25, 100, 500] as const;
export const TIP_GIFT_BADGES = ["Rose", "Crown", "Spotlight", "Rocket", "Heart"] as const;
export type TipGiftBadge = (typeof TIP_GIFT_BADGES)[number];

export const TIP_SURFACES = [
  "social-post",
  "social-comment",
  "live-stream",
  "live-chat",
  "dm",
  "dating-profile",
  "board-thread",
  "activity-ticker",
] as const;
export type TipSurface = (typeof TIP_SURFACES)[number];

export const TIP_RECIPIENT_BPS = 8500;
export const TIP_PLATFORM_BPS = 1000;
export const TIP_CHARITY_BPS = 500;

export const DATE_RAFFLE_DEFAULT_TICKET = 500;
export const DATE_RAFFLE_CHARITY_BPS = 5000;
export const DATE_RAFFLE_HOST_BPS = 4000;
export const DATE_RAFFLE_PLATFORM_BPS = 1000;

export const SUPER_GIFT_COST_SKY444T = 25;
export const SOCIAL_SANDBOX_GRANT_SKY444T = 1000;

export const UNIVERSAL_TIP_DISCLAIMER =
  `${SKY444T_TOKEN.disclaimer} Tips, Super-Gifts, and Charity Date Raffles move in-app SKY444T utility credits on the sandbox ledger. They are not cash, not a paid dating service, and not a fiat donation.`;

export const DATING_CONSENT_DISCLOSURE =
  "Dating is an opt-in 18+ consensual social experience for PGP-verified members. Charity Date Raffles sell a chance at a virtual coffee or social experience, never a guaranteed date, and never a real-money prize. SKY444T remains a $0-value Sepolia testnet utility credit.";

function assertWholeAmount(amount: number, label: string) {
  if (!Number.isInteger(amount) || amount < 1) {
    throw new Error(`${label} must be a positive whole SKY444T amount.`);
  }
}

function bpsOf(amount: number, bps: number) {
  return Math.floor((amount * bps) / 10_000);
}

export function splitUniversalTip(amount: number) {
  assertWholeAmount(amount, "Tip");
  const recipient = bpsOf(amount, TIP_RECIPIENT_BPS);
  const platform = bpsOf(amount, TIP_PLATFORM_BPS);
  const charity = Math.max(0, amount - recipient - platform);
  return { amount, recipient, platform, charity, recipientBps: TIP_RECIPIENT_BPS, platformBps: TIP_PLATFORM_BPS, charityBps: TIP_CHARITY_BPS };
}

export function splitDateRaffleTicket(amount: number) {
  assertWholeAmount(amount, "Raffle ticket");
  const charity = bpsOf(amount, DATE_RAFFLE_CHARITY_BPS);
  const host = bpsOf(amount, DATE_RAFFLE_HOST_BPS);
  const platform = Math.max(0, amount - charity - host);
  return { amount, charity, host, platform, charityBps: DATE_RAFFLE_CHARITY_BPS, hostBps: DATE_RAFFLE_HOST_BPS, platformBps: DATE_RAFFLE_PLATFORM_BPS };
}

export function isTipGiftBadge(value: string | null | undefined): value is TipGiftBadge {
  return Boolean(value && (TIP_GIFT_BADGES as readonly string[]).includes(value));
}

export function isTipSurface(value: string): value is TipSurface {
  return (TIP_SURFACES as readonly string[]).includes(value);
}
