import {
  DOGE_CONFIRMATIONS_REQUIRED,
  MEME_COIN_AMOUNT_EPSILON,
  MEME_COIN_QUOTE_TTL_MS,
  TRUMP_CONFIRMATIONS_REQUIRED,
  type PayableMemeCoinId,
} from "./meme-coins";

export const MEME_PAYMENT_STATUSES = [
  "pending",
  "confirming",
  "paid",
  "underpaid",
  "overpaid",
  "expired",
] as const;

export type MemePaymentStatus = (typeof MEME_PAYMENT_STATUSES)[number];

export type MemePaymentPurpose = "shop" | "dropship" | "tip";

export function requiredConfirmations(coin: PayableMemeCoinId): number {
  return coin === "doge" ? DOGE_CONFIRMATIONS_REQUIRED : TRUMP_CONFIRMATIONS_REQUIRED;
}

export function quoteExpiry(now = Date.now()): number {
  return now + MEME_COIN_QUOTE_TTL_MS;
}

export function uniqueQuotedAmount(baseAmount: number, paymentNonce: number, decimals: number): string {
  if (!Number.isFinite(baseAmount) || baseAmount <= 0) {
    throw new Error("Quoted meme-coin amount must be positive.");
  }
  const unit = 10 ** decimals;
  const dustUnits = (Math.abs(Math.floor(paymentNonce)) % 9000) + 1;
  const quoted = Math.ceil(baseAmount * unit) / unit + dustUnits / unit;
  return quoted.toFixed(decimals);
}

export function classifyMemePayment(input: {
  quotedAmount: number;
  receivedAmount: number;
  confirmations: number;
  requiredConfirmations: number;
  expiresAt: number;
  now?: number;
}): MemePaymentStatus {
  const now = input.now ?? Date.now();
  const received = Number.isFinite(input.receivedAmount) ? input.receivedAmount : 0;
  const quoted = input.quotedAmount;
  const seen = received > MEME_COIN_AMOUNT_EPSILON;

  if (!seen) {
    return now > input.expiresAt ? "expired" : "pending";
  }

  if (input.confirmations < input.requiredConfirmations) {
    return now > input.expiresAt ? "expired" : "confirming";
  }

  if (now > input.expiresAt) {
    return "expired";
  }

  if (received + MEME_COIN_AMOUNT_EPSILON < quoted) return "underpaid";
  if (received > quoted + MEME_COIN_AMOUNT_EPSILON) return "overpaid";
  return "paid";
}

export function paymentFulfillsOrder(status: MemePaymentStatus): boolean {
  return status === "paid" || status === "overpaid";
}
