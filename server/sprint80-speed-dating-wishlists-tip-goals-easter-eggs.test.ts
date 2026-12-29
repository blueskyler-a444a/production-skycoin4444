import { describe, expect, it } from "vitest";
import { TRPCError } from "@trpc/server";
import {
  matchEasterEggTrigger,
  remainingMs,
  splitIcebreakerTip,
  splitWishlistGift,
  stripPersonalContact,
} from "@shared/sprint80";
import { parseVoiceCommand } from "@/lib/voiceCommandParser";
import { upsertDatingProfile } from "./dating-hub-store";
import {
  decideSpeedDating,
  forceExpireRoundForTests,
  getSpeedDatingState,
  joinSpeedDatingQueue,
  resetSpeedDatingMemoryForTests,
  sendIcebreakerTip,
  sendSpeedDatingChat,
} from "./speed-dating-store";
import {
  addWishlistItem,
  buyerSafeGiftHasNoShipping,
  giftWishlistItem,
  listAdminWishlistGifts,
  listBuyerWishlistGifts,
  resetWishlistMemoryForTests,
  saveWishlistShipping,
} from "./wishlist-gifting-store";
import { createTipGoal, getActiveTipGoal, incrementTipGoal, resetTipGoalMemoryForTests } from "./tip-goal-store";
import {
  getPublicEasterEgg,
  listAdminEasterEggs,
  resetEasterEggMemoryForTests,
  unlockEasterEgg,
  updateEasterEgg,
} from "./easter-egg-store";
import { creditSandboxAmount } from "./ecosystem-pillars-store";
import { sendUniversalTip } from "./universal-tips-store";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { appRouter } from "./routers";

function uniqueUser(offset: number) {
  return 800000 + offset + (Date.now() % 100000);
}

async function seedUser(id: number, role: "user" | "admin" = "user") {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({ id, openId: `sprint80-${id}`, name: `sprint80-${id}`, username: `s80${id}`, role });
  } catch {
    // Unique id/openId collisions are fine on reruns.
  }
}

async function optIn(userId: number, handle: string) {
  await seedUser(userId);
  return upsertDatingProfile(userId, {
    handle,
    bio: "Consensual 18+ social matching",
    interests: "stars",
    vibeTags: "kind",
    city: "Remote",
    remoteOk: true,
    lookingFor: "chat",
    optedIn: true,
    ageConfirmed: true,
  });
}

describe("Sprint 80 speed dating, wishlists, tip goals, and Easter eggs", () => {
  it("splits icebreaker tips 85/10/5 creator/charity/platform and wishlist gifts 10% charity", () => {
    expect(splitIcebreakerTip(100)).toMatchObject({ creator: 85, charity: 10, platform: 5 });
    expect(splitIcebreakerTip(5)).toMatchObject({ creator: 4, charity: 0, platform: 1 });
    expect(splitWishlistGift(50)).toMatchObject({ charity: 5, platform: 45 });
    expect(remainingMs(Date.now() + 1500)).toBeGreaterThan(0);
  });

  it("pairs two 18+ opted-in users into a 3-minute round, chats, and unlocks a mutual match thread", async () => {
    await resetSpeedDatingMemoryForTests();
    const a = uniqueUser(1);
    const b = uniqueUser(2);
    await optIn(a, "alpha");
    await optIn(b, "beta");
    const first = await joinSpeedDatingQueue(a);
    expect(first.success).toBe(true);
    expect(first.success && first.queued).toBe(true);
    const second = await joinSpeedDatingQueue(b);
    expect(second.success).toBe(true);
    expect(second.success && second.queued).toBe(false);
    const roundId = second.success && second.round ? second.round.id : 0;
    expect(roundId).toBeGreaterThan(0);
    const chat = await sendSpeedDatingChat(a, roundId, "Hello from the roulette");
    expect(chat.success).toBe(true);
    const pending = await decideSpeedDating(a, roundId, "match");
    expect(pending.success && pending.matched).toBe(false);
    const matched = await decideSpeedDating(b, roundId, "match");
    expect(matched.success && matched.matched).toBe(true);
    if (matched.success && matched.matched) {
      expect(matched.badge).toBe("Speed-Dating Match");
      expect(matched.threadId).toBeTruthy();
    }
  });

  it("enforces the 18+ dating gate, extend handshake, next, and timer expiry", async () => {
    await resetSpeedDatingMemoryForTests();
    const gated = uniqueUser(3);
    await seedUser(gated);
    const blocked = await joinSpeedDatingQueue(gated);
    expect(blocked.success).toBe(false);

    const a = uniqueUser(4);
    const b = uniqueUser(5);
    await optIn(a, "gamma");
    await optIn(b, "delta");
    await joinSpeedDatingQueue(a);
    const paired = await joinSpeedDatingQueue(b);
    const roundId = paired.success && paired.round ? paired.round.id : 0;
    const waitExtend = await decideSpeedDating(a, roundId, "extend");
    expect(waitExtend.success && "waitingForPeer" in waitExtend && waitExtend.waitingForPeer).toBe(true);
    const extended = await decideSpeedDating(b, roundId, "extend");
    expect(extended.success && "extended" in extended && extended.extended).toBe(true);
    await forceExpireRoundForTests(roundId);
    const expired = await getSpeedDatingState(a);
    expect(expired.success && expired.round).toBeFalsy();
    const nextA = uniqueUser(6);
    const nextB = uniqueUser(7);
    await optIn(nextA, "epsilon");
    await optIn(nextB, "zeta");
    await joinSpeedDatingQueue(nextA);
    const nextPair = await joinSpeedDatingQueue(nextB);
    const nextRound = nextPair.success && nextPair.round ? nextPair.round.id : 0;
    const advanced = await decideSpeedDating(nextA, nextRound, "next");
    expect(advanced.success && "advanced" in advanced && advanced.advanced).toBe(true);
  });

  it("records an icebreaker tip on the 85/10/5 split", async () => {
    await resetSpeedDatingMemoryForTests();
    const a = uniqueUser(8);
    const b = uniqueUser(9);
    await optIn(a, "eta");
    await optIn(b, "theta");
    await creditSandboxAmount(a, 50, "sandboxStarterGrant", "sprint80-ice");
    await joinSpeedDatingQueue(a);
    const paired = await joinSpeedDatingQueue(b);
    const roundId = paired.success && paired.round ? paired.round.id : 0;
    const tipped = await sendIcebreakerTip(a, roundId, 10);
    expect(tipped.success, tipped.success ? "" : tipped.message).toBe(true);
    if (tipped.success) expect(tipped.split).toMatchObject({ creator: 8, charity: 1, platform: 1 });
  });

  it("gifts a wishlist item without exposing shipping to the buyer and routes 10% to charity", async () => {
    await resetWishlistMemoryForTests();
    const buyer = uniqueUser(10);
    const recipient = uniqueUser(11);
    await seedUser(buyer);
    await seedUser(recipient);
    await creditSandboxAmount(buyer, 5000, "sandboxStarterGrant", "sprint80-wish");
    const added = await addWishlistItem(recipient, "SS-FIDO2-OBSIDIAN");
    expect(added.success).toBe(true);
    const missingAddress = await giftWishlistItem({ buyerId: buyer, recipientId: recipient, sku: "SS-FIDO2-OBSIDIAN", paymentMethod: "sky444t" });
    expect(missingAddress.success).toBe(false);
    await saveWishlistShipping(recipient, {
      shippingName: "Recipient",
      shippingLine1: "100 Private Lane",
      shippingCity: "Hidden",
      shippingRegion: "NA",
      shippingPostal: "00000",
      shippingCountry: "US",
    });
    const gifted = await giftWishlistItem({ buyerId: buyer, recipientId: recipient, sku: "SS-FIDO2-OBSIDIAN", paymentMethod: "sky444t" });
    expect(gifted.success).toBe(true);
    if (gifted.success) {
      expect(buyerSafeGiftHasNoShipping(gifted.gift)).toBe(true);
      expect(JSON.stringify(gifted.gift)).not.toContain("Private Lane");
      expect(gifted.gift.charityAmount).toBe(Math.floor(gifted.gift.amountSky444t * 0.1));
    }
    const buyerView = await listBuyerWishlistGifts(buyer);
    expect(JSON.stringify(buyerView)).not.toContain("Private Lane");
    const adminView = await listAdminWishlistGifts();
    expect(adminView[0]?.shipping.line1).toBe("100 Private Lane");
    const stripeClosed = await giftWishlistItem({ buyerId: buyer, recipientId: recipient, sku: "SS-FIDO2-OBSIDIAN", paymentMethod: "stripe" });
    if (!process.env.STRIPE_SECRET_KEY) expect(stripeClosed.success).toBe(false);
  });

  it("increments a live tip goal atomically and unlocks at 100%", async () => {
    await resetTipGoalMemoryForTests();
    const creator = uniqueUser(12);
    const fan = uniqueUser(13);
    await seedUser(creator);
    await seedUser(fan);
    const created = await createTipGoal({
      creatorId: creator,
      title: "Studio lights",
      targetAmount: 20,
      rewardDescription: "Thank-you shoutout",
      charityCause: "Charity Impact",
    });
    expect(created.success).toBe(true);
    const first = await incrementTipGoal({ creatorId: creator, senderId: fan, amount: 8, source: "live-stream" });
    expect(first.success && first.incremented).toBe(true);
    expect(first.goal?.currentAmount).toBe(8);
    expect(first.unlocked).toBe(false);
    await creditSandboxAmount(fan, 50, "sandboxStarterGrant", "sprint80-goal");
    const tipped = await sendUniversalTip({ senderId: fan, recipientId: creator, amount: 12, surface: "live-stream", targetId: "1" });
    expect(tipped.success).toBe(true);
    const completed = await getActiveTipGoal(creator);
    expect(completed).toBeNull();
    const afterTip = await createTipGoal({
      creatorId: creator,
      title: "Encore lights",
      targetAmount: 10,
      rewardDescription: "A second milestone after unlock",
    });
    expect(afterTip.success).toBe(true);
  });

  it("returns Easter eggs without contact info and rejects non-admin updates", async () => {
    await resetEasterEggMemoryForTests();
    expect(matchEasterEggTrigger("4444kids")).toBe("kids");
    expect(matchEasterEggTrigger("kaylee4444")).toBe("kaylee");
    expect(matchEasterEggTrigger("kayleealexis")).toBe("kaylee");
    expect(parseVoiceCommand("for my kids")).toMatchObject({ kind: "easter-egg", eggKey: "kids" });
    expect(parseVoiceCommand("for Kaylee")).toMatchObject({ kind: "easter-egg", eggKey: "kaylee" });
    const kids = await getPublicEasterEgg("kids");
    expect(kids.success).toBe(true);
    if (kids.success) {
      expect(kids.egg.title).toContain("Always Proud");
      expect(JSON.stringify(kids.egg)).not.toMatch(/@|555-|street/i);
    }
    const unlocked = await unlockEasterEgg("kaylee", null);
    expect(unlocked.success).toBe(true);
    const blocked = await updateEasterEgg({ eggKey: "kids", customNotes: "call me at 555-0100 or kid@example.com" });
    expect(blocked.success).toBe(false);
    expect(stripPersonalContact("email kid@example.com")).toContain("[redacted]");

    const userCaller = appRouter.createCaller({
      user: { id: 1, role: "user", openId: "user" },
      req: { headers: {} },
      res: {},
    } as never);
    await expect(userCaller.easterEggs.adminUpdate({ eggKey: "kids", title: "Nope title" })).rejects.toBeInstanceOf(TRPCError);
    const adminId = uniqueUser(14);
    await seedUser(adminId, "admin");
    const adminCaller = appRouter.createCaller({
      user: { id: adminId, role: "admin", openId: "admin", loginMethod: "pgp" },
      req: { headers: {} },
      res: {},
    } as never);
    const saved = await adminCaller.easterEggs.adminUpdate({
      eggKey: "kids",
      kidsNames: "Little Legends",
      customNotes: "Starlight forever",
      enabled: true,
    });
    expect(saved.success).toBe(true);
    const listed = await listAdminEasterEggs();
    expect(listed.some((egg) => egg.eggKey === "kids")).toBe(true);
  });
});
