export function assertWholeSky444t(amount: number, label = "Amount"): number {
  if (!Number.isInteger(amount) || amount < 1) {
    throw new Error(`${label} must be a positive whole SKY444T amount.`);
  }
  return amount;
}

export function applyLedgerDelta(balance: number, delta: number): number {
  if (!Number.isInteger(balance) || !Number.isInteger(delta)) {
    throw new Error("Ledger math requires whole SKY444T amounts.");
  }
  const next = balance + delta;
  if (next < 0) {
    throw new Error("Insufficient SKY444T test-token balance.");
  }
  return next;
}

export function previewTransfer(senderBalance: number, amount: number) {
  assertWholeSky444t(amount, "Transfer amount");
  const senderAfter = applyLedgerDelta(senderBalance, -amount);
  return { senderAfter, recipientCredit: amount };
}

export function previewTipSplit(amount: number) {
  assertWholeSky444t(amount, "Tip amount");
  const recipient = Math.floor((amount * 8500) / 10_000);
  const platform = Math.floor((amount * 1000) / 10_000);
  const charity = amount - recipient - platform;
  if (recipient + platform + charity !== amount) {
    throw new Error("Tip split must conserve the original amount.");
  }
  return { amount, recipient, platform, charity };
}

export function stakingRewardForElapsed(amount: number, aprBps: number, elapsedMs: number): number {
  assertWholeSky444t(amount, "Stake amount");
  if (!Number.isInteger(aprBps) || aprBps < 0) {
    throw new Error("APR bps must be a non-negative integer.");
  }
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0;
  const yearMs = 365 * 24 * 60 * 60 * 1000;
  return Math.floor((amount * aprBps * elapsedMs) / (10_000 * yearMs));
}

export function previewSwap(amount: number, rate: number) {
  assertWholeSky444t(amount, "Swap amount");
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error("Swap rate must be positive.");
  }
  const received = Math.floor(amount * rate);
  if (received < 1) {
    throw new Error("Swap would return less than 1 SKY444T.");
  }
  return { spent: amount, received };
}
