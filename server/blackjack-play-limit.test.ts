import { describe, expect, it } from "vitest";
import {
  grantGuestChipRefill,
  guestNeedsChipRefill,
  refillGuestChips,
} from "@shared/guest-play";
import { rateLimiter } from "./scaling-config";
import {
  actGuestBlackjack,
  dealGuestBlackjack,
  refillGuestPlayChips,
  resetGuestBlackjack,
  resetGuestPlayMemoryForTests,
  startGuestPlay,
} from "./guest-play-store";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function guestContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: { cookie: "" } } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
  };
}

async function playHands(token: string, hands: number, wager = 10) {
  let lastChips = 0;
  for (let i = 0; i < hands; i += 1) {
    let dealt = await dealGuestBlackjack({ token, wager, clientSeed: `limit-${i}` });
    if (!dealt.success && "message" in dealt && /chips/i.test(dealt.message)) {
      const filled = await refillGuestPlayChips(token);
      expect(filled.success, `refill ${i + 1}`).toBe(true);
      dealt = await dealGuestBlackjack({ token, wager, clientSeed: `limit-${i}-refill` });
    }
    expect(dealt.success, `deal ${i + 1}: ${"message" in dealt ? dealt.message : ""}`).toBe(true);
    if (!dealt.success) return lastChips;
    lastChips = dealt.chips;
    if (dealt.table.phase === "player") {
      const stood = await actGuestBlackjack({ token, action: "stand" });
      expect(stood.success, `stand ${i + 1}: ${"message" in stood ? stood.message : ""}`).toBe(true);
      if (stood.success) lastChips = stood.chips;
    }
    expect(lastChips).toBeGreaterThanOrEqual(0);
  }
  return lastChips;
}

describe("blackjack play-limit glitch", () => {
  it("refills demo chips on a new UTC day and on demand when broke", () => {
    expect(refillGuestChips(12, "1999-01-01", "2026-12-29")).toMatchObject({ chips: 1000, refilled: true });
    expect(refillGuestChips(1200, "1999-01-01", "2026-12-29").chips).toBe(1200);
    expect(guestNeedsChipRefill(12)).toBe(true);
    expect(grantGuestChipRefill(12)).toEqual({ chips: 1000, refilled: true });
    expect(grantGuestChipRefill(80).refilled).toBe(false);
  });

  it("lets guest blackjack use 120 actions a minute", () => {
    expect(rateLimiter.configs["api:guest.play"]).toMatchObject({ windowMs: 60_000, maxRequests: 120 });
  });

  it("plays 50 guest blackjack hands without a daily cap or rate-limit lock", async () => {
    resetGuestPlayMemoryForTests();
    const started = await startGuestPlay(undefined, "fifty-hands");
    rateLimiter.reset(`guest:${started.nonce}`, "api:guest.play");
    const chips = await playHands(started.token, 50, 10);
    expect(chips).toBeGreaterThanOrEqual(0);
    const again = await dealGuestBlackjack({ token: started.token, wager: 10, clientSeed: "fifty-hands-again" });
    if (!again.success && again.chips < 10) {
      const filled = await refillGuestPlayChips(started.token);
      expect(filled.success).toBe(true);
      if (filled.success) expect(filled.chips).toBe(1000);
      const resumed = await dealGuestBlackjack({ token: started.token, wager: 10, clientSeed: "fifty-hands-resume" });
      expect(resumed.success).toBe(true);
    } else {
      expect(again.success).toBe(true);
    }
  });

  it("does not block play after the optional daily reminder threshold", async () => {
    resetGuestPlayMemoryForTests();
    const caller = appRouter.createCaller(guestContext());
    const started = await caller.guestPlay.start({ clientSeed: "daily-nudge" });
    rateLimiter.reset(`guest:${started.nonce}`, "api:guest.play");
    await playHands(started.token, 30, 10);
    const next = await caller.guestPlay.dealBlackjack({ token: started.token, wager: 10, clientSeed: "after-cap" });
    expect(next.success).toBe(true);
  });

  it("refills 1,000 chips when a guest is broke and resets a live hand", async () => {
    resetGuestPlayMemoryForTests();
    const started = await startGuestPlay(undefined, "broke-reset");
    rateLimiter.reset(`guest:${started.nonce}`, "api:guest.play");
    let chips = started.chips;
    for (let i = 0; i < 40 && chips >= 50; i += 1) {
      const dealt = await dealGuestBlackjack({ token: started.token, wager: 50, clientSeed: `broke-${i}` });
      if (!dealt.success) break;
      chips = dealt.chips;
      if (dealt.table.phase === "player") {
        const stood = await actGuestBlackjack({ token: started.token, action: "stand" });
        if (stood.success) chips = stood.chips;
      }
    }
    if (chips >= 50) {
      const live = await dealGuestBlackjack({ token: started.token, wager: 10, clientSeed: "reset-live" });
      expect(live.success).toBe(true);
      if (live.success) chips = live.chips;
      if (live.success && live.table.phase === "player") {
        const stood = await actGuestBlackjack({ token: started.token, action: "stand" });
        if (stood.success) chips = stood.chips;
      }
    }
    const reset = await resetGuestBlackjack(started.token);
    expect(reset.success).toBe(true);
    if (reset.success) expect(reset.table.phase).toBe("idle");

    if (chips < 50) {
      const filled = await refillGuestPlayChips(started.token);
      expect(filled.success).toBe(true);
      if (filled.success) expect(filled.chips).toBe(1000);
    } else {
      const refused = await refillGuestPlayChips(started.token);
      expect(refused.success).toBe(false);
    }
    const deal = await dealGuestBlackjack({ token: started.token, wager: 10, clientSeed: "after-reset" });
    expect(deal.success).toBe(true);
  });
});
