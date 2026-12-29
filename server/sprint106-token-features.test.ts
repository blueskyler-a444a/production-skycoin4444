import { afterEach, describe, expect, it } from "vitest";
import {
  getTokenFeatureSnapshot,
  isPayoutsEnabled,
  isTokenFiatSalesEnabled,
  isTokenRewardsEnabled,
  isWalletEnabled,
} from "@shared/token-features";
import {
  applyLedgerDelta,
  previewTipSplit,
  previewTransfer,
  stakingRewardForElapsed,
} from "@shared/token-ledger-math";
import { creditSandboxAmount, getUserSky444tBalance } from "./ecosystem-pillars-store";
import { getDb } from "./db";
import { users } from "../drizzle/schema";

async function seedUser(id: number) {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({ id, openId: `sprint106-${id}`, name: `sprint106-${id}`, username: `s106${id}` });
  } catch {
    // Unique collisions are fine on reruns.
  }
}
import {
  attestWagerAge,
  freezeAccount,
  resetTokenLedgerMemoryForTests,
  reverseLedgerEntry,
  stakeSky444t,
  swapSky444t,
  tipSky444t,
  transferSky444t,
} from "./token-ledger";

const FLAG_KEYS = [
  "ENABLE_FINANCIAL_FEATURES",
  "ENABLE_TOKEN_REWARDS",
  "ENABLE_TOKEN_TIPS",
  "ENABLE_TOKEN_TRANSFERS",
  "ENABLE_TOKEN_STAKING",
  "ENABLE_TOKEN_SWAPS",
  "ENABLE_WALLET",
  "ENABLE_TOKEN_WAGERS",
  "ENABLE_TOKEN_FIAT_SALES",
  "ENABLE_PAYOUTS",
] as const;

const previous = Object.fromEntries(FLAG_KEYS.map((key) => [key, process.env[key]]));

function enableTokenFlags() {
  process.env.ENABLE_FINANCIAL_FEATURES = "false";
  process.env.ENABLE_TOKEN_REWARDS = "true";
  process.env.ENABLE_TOKEN_TIPS = "true";
  process.env.ENABLE_TOKEN_TRANSFERS = "true";
  process.env.ENABLE_TOKEN_STAKING = "true";
  process.env.ENABLE_TOKEN_SWAPS = "true";
  process.env.ENABLE_WALLET = "true";
  process.env.ENABLE_TOKEN_WAGERS = "true";
  process.env.ENABLE_TOKEN_FIAT_SALES = "true";
  process.env.ENABLE_PAYOUTS = "true";
}

afterEach(() => {
  for (const key of FLAG_KEYS) {
    const value = previous[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  resetTokenLedgerMemoryForTests();
});

describe("Sprint 106 token feature flags and ledger math", () => {
  it("defaults granular flags off and keeps fiat sales and payouts forced off", () => {
    for (const key of FLAG_KEYS) delete process.env[key];
    const snapshot = getTokenFeatureSnapshot();
    expect(snapshot.wallet).toBe(false);
    expect(snapshot.rewards).toBe(false);
    expect(isTokenFiatSalesEnabled()).toBe(false);
    expect(isPayoutsEnabled()).toBe(false);
  });

  it("lets granular env flags turn token features on without the master override", () => {
    enableTokenFlags();
    expect(isWalletEnabled()).toBe(true);
    expect(isTokenRewardsEnabled()).toBe(true);
    expect(isTokenFiatSalesEnabled()).toBe(false);
    expect(isPayoutsEnabled()).toBe(false);
  });

  it("keeps master override for backwards compatible token features only", () => {
    for (const key of FLAG_KEYS) delete process.env[key];
    process.env.ENABLE_FINANCIAL_FEATURES = "true";
    expect(isWalletEnabled()).toBe(true);
    expect(isTokenRewardsEnabled()).toBe(true);
    expect(isTokenFiatSalesEnabled()).toBe(false);
    expect(isPayoutsEnabled()).toBe(false);
  });

  it("rejects negative balances and conserves transfer amounts", () => {
    expect(() => applyLedgerDelta(3, -4)).toThrow(/Insufficient/);
    expect(previewTransfer(10, 4)).toEqual({ senderAfter: 6, recipientCredit: 4 });
    expect(previewTipSplit(100)).toEqual({ amount: 100, recipient: 85, platform: 10, charity: 5 });
    expect(stakingRewardForElapsed(1000, 800, 0)).toBe(0);
  });

  it("transfers atomically, blocks double spends, and honors idempotency", async () => {
    enableTokenFlags();
    const senderId = 1060100 + Math.floor(Math.random() * 1000);
    const recipientId = senderId + 1;
    await seedUser(senderId);
    await seedUser(recipientId);
    await creditSandboxAmount(senderId, 40, "sandboxStarterGrant", `s106-a-${senderId}`);
    await creditSandboxAmount(recipientId, 1, "sandboxStarterGrant", `s106-b-${recipientId}`);
    const senderBefore = await getUserSky444tBalance(senderId);
    const recipientBefore = await getUserSky444tBalance(recipientId);
    const key = `xfer-once-${senderId}`;
    const first = await transferSky444t({ fromUserId: senderId, to: String(recipientId), amount: 10, idempotencyKey: key });
    expect(first.success, "message" in first ? first.message : "").toBe(true);
    const replay = await transferSky444t({ fromUserId: senderId, to: String(recipientId), amount: 10, idempotencyKey: key });
    expect(replay.success).toBe(true);
    expect(await getUserSky444tBalance(senderId)).toBe(senderBefore - 10);
    expect(await getUserSky444tBalance(recipientId)).toBe(recipientBefore + 10);
    const overdraft = await transferSky444t({ fromUserId: senderId, to: String(recipientId), amount: 1000, idempotencyKey: `xfer-over-${senderId}` });
    expect(overdraft.success).toBe(false);
    expect(await getUserSky444tBalance(senderId)).toBeGreaterThanOrEqual(0);
  });

  it("stakes, swaps, tips, freezes, and reverses on the testnet ledger", async () => {
    enableTokenFlags();
    const actorId = 1061100 + Math.floor(Math.random() * 1000);
    const peerId = actorId + 1;
    await seedUser(actorId);
    await seedUser(peerId);
    await creditSandboxAmount(actorId, 80, "sandboxStarterGrant", `s106-c-${actorId}`);
    await creditSandboxAmount(peerId, 5, "sandboxStarterGrant", `s106-d-${peerId}`);
    const staked = await stakeSky444t({ userId: actorId, poolId: "flex-7", amount: 10, idempotencyKey: `stake-${actorId}` });
    expect(staked.success).toBe(true);
    const swapped = await swapSky444t({ userId: actorId, from: "SKY444T", to: "tCREDIT", amount: 5, idempotencyKey: `swap-${actorId}` });
    expect(swapped.success).toBe(true);
    const blocked = await swapSky444t({ userId: actorId, from: "DOGE", to: "SKY444T", amount: 5, idempotencyKey: `swap-doge-${actorId}` });
    expect(blocked.success).toBe(false);
    const tipped = await tipSky444t({ fromUserId: actorId, recipientId: peerId, amount: 10, idempotencyKey: `tip-${actorId}` });
    expect(tipped.success).toBe(true);
    await freezeAccount(1, actorId, true, "test freeze");
    const frozen = await transferSky444t({ fromUserId: actorId, to: String(peerId), amount: 1, idempotencyKey: `xfer-frozen-${actorId}` });
    expect(frozen.success).toBe(false);
    await freezeAccount(1, actorId, false, "test unfreeze");
    const reversed = await reverseLedgerEntry(1, peerId, 1, "test reverse");
    expect(reversed.success).toBe(true);
    const attested = await attestWagerAge(actorId, true);
    expect(attested.success).toBe(true);
  });
});
