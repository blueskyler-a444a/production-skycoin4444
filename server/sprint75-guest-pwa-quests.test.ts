import { describe, expect, it } from "vitest";
import {
  claimGuestWelcomeBonus,
  playGuestDemoSpin,
  resetGuestSandboxMemoryForTests,
  startGuestSandbox,
  verifyGuestToken,
} from "./guest-sandbox-store";
import {
  claimStarterStep,
  completeStarterStep,
  getStarterProgress,
  noteStarterDating,
  noteStarterSignup,
  noteStarterTip,
  resetStarterQuestMemoryForTests,
} from "./starter-quest-store";
import {
  registerPushSubscription,
  resetPushMemoryForTests,
  sendTestPush,
  unregisterPushSubscription,
  validatePushSubscription,
  getPushStatus,
} from "./web-push-store";
import { GUEST_SANDBOX_MAX_SPINS, GUEST_WELCOME_BONUS_SKY444T } from "@shared/guest-sandbox";
import { STARTER_QUEST_TOTAL_SKY444T } from "@shared/starter-quests";
import { creditSandboxAmount } from "./ecosystem-pillars-store";
import { getDb } from "./db";
import { users } from "../drizzle/schema";

function uniqueUser(offset: number) {
  return 750000 + offset + (Date.now() % 100000);
}

async function seedUser(id: number) {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({ id, openId: `sprint75-${id}`, name: `sprint75-${id}`, username: `s75${id}` });
  } catch {
    // Unique id/openId collisions are fine on reruns.
  }
}

describe("Sprint 75 guest sandbox, starter quests, and push", () => {
  it("issues a signed guest token and rejects tampering", async () => {
    resetGuestSandboxMemoryForTests();
    const started = await startGuestSandbox();
    expect(verifyGuestToken(started.token)?.nonce).toBe(started.nonce);
    expect(verifyGuestToken(`${started.token}x`)).toBeNull();
    expect(started.spinsRemaining).toBe(GUEST_SANDBOX_MAX_SPINS);
  });

  it("allows exactly 3 demo spins and caps pending winnings at 50", async () => {
    resetGuestSandboxMemoryForTests();
    const started = await startGuestSandbox();
    let last = started;
    for (let i = 0; i < 3; i += 1) {
      const spin = await playGuestDemoSpin(started.token);
      expect(spin.success).toBe(true);
      if (spin.success) {
        expect(spin.pendingWinnings).toBeLessThanOrEqual(50);
        last = spin;
      }
    }
    expect(last.spinsUsed).toBe(3);
    const blocked = await playGuestDemoSpin(started.token);
    expect(blocked.success).toBe(false);
  });

  it("credits the welcome bonus once per user", async () => {
    resetGuestSandboxMemoryForTests();
    const userId = uniqueUser(1);
    await seedUser(userId);
    const started = await startGuestSandbox();
    await playGuestDemoSpin(started.token);
    const first = await claimGuestWelcomeBonus(userId, started.token);
    expect(first.success).toBe(true);
    if (first.success) {
      expect(first.alreadyClaimed).toBe(false);
      expect(first.amount).toBe(GUEST_WELCOME_BONUS_SKY444T);
    }
    const second = await claimGuestWelcomeBonus(userId, started.token);
    expect(second.success).toBe(true);
    if (second.success) {
      expect(second.alreadyClaimed).toBe(true);
      expect(second.amount).toBe(0);
    }
  });

  it("progresses starter quests and blocks double claims", async () => {
    resetStarterQuestMemoryForTests();
    const userId = uniqueUser(11);
    await seedUser(userId);
    await noteStarterSignup(userId);
    await completeStarterStep(userId, "spin-charity-wager");
    await noteStarterTip(userId);
    await completeStarterStep(userId, "post-or-reply-board");
    await noteStarterDating(userId);
    const progress = await getStarterProgress(userId);
    expect(progress.completedCount).toBe(5);
    expect(progress.totalSky444t).toBe(STARTER_QUEST_TOTAL_SKY444T);
    const locked = await claimStarterStep(userId, "missing-step");
    expect(locked.success).toBe(false);
    const first = await claimStarterStep(userId, "save-pgp-key");
    expect(first.success).toBe(true);
    if (first.success) expect(first.amount).toBe(20);
    const again = await claimStarterStep(userId, "save-pgp-key");
    expect(again.success).toBe(true);
    if (again.success) {
      expect(again.alreadyClaimed).toBe(true);
      expect(again.amount).toBe(0);
    }
    const unfinishedUser = uniqueUser(12);
    await seedUser(unfinishedUser);
    const early = await claimStarterStep(unfinishedUser, "send-first-tip");
    expect(early.success).toBe(false);
  });

  it("validates and registers push subscriptions without crashing when VAPID is absent", async () => {
    resetPushMemoryForTests();
    expect(validatePushSubscription({ endpoint: "http://insecure.example/push", p256dh: "abcd1234", auth: "abcd1234" }).success).toBe(false);
    expect(validatePushSubscription({
      endpoint: "https://push.example/endpoint/abc",
      p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM",
      auth: "tBHItJI5svbpez7KI4CCXg",
    }).success).toBe(true);
    const pushUser = uniqueUser(21);
    const endpoint = `https://push.example/endpoint/${pushUser}`;
    const registered = await registerPushSubscription({
      userId: pushUser,
      endpoint,
      p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM",
      auth: "tBHItJI5svbpez7KI4CCXg",
      userAgent: "vitest",
    });
    expect(registered.success).toBe(true);
    const status = await getPushStatus(pushUser);
    expect(status.subscribed).toBe(true);
    const test = await sendTestPush(pushUser);
    expect(test.success).toBe(true);
    await unregisterPushSubscription(pushUser, endpoint);
    const after = await getPushStatus(pushUser);
    expect(after.subscribed).toBe(false);
  });

  it("keeps sandbox credits available for starter rewards", async () => {
    const userId = uniqueUser(31);
    await seedUser(userId);
    const credited = await creditSandboxAmount(userId, 5, "sprint75Test", "seed");
    expect(credited.success).toBe(true);
  });
});
