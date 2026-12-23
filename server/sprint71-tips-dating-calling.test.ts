import { describe, expect, it } from "vitest";
import { splitDateRaffleTicket, splitUniversalTip } from "@shared/universal-tips";
import { drawProvablyFairWinner, hashServerSeed } from "@shared/dating-raffle";
import { sendUniversalTip, getTipMarginSummary } from "./universal-tips-store";
import { ensureThread, sendInboxMessage, listMessages, markInboxRead, startCall, postCallSignal, listCallSignals } from "./private-inbox-store";
import { upsertDatingProfile, likeDatingProfile, createDateRaffle, enterDateRaffle, drawDateRaffle } from "./dating-hub-store";
import { creditSandboxAmount } from "./ecosystem-pillars-store";
import { getDb } from "./db";
import { users } from "../drizzle/schema";

async function seedUser(id: number) {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({ id, openId: `sprint71-${id}`, name: `sprint71-${id}`, username: `sprint71-${id}` });
  } catch {
    // Unique id/openId collisions are fine on reruns.
  }
}

describe("Sprint 71 universal tips, inbox calling, and dating raffles", () => {
  it("splits tips 85/10/5 and raffle tickets 50/40/10", () => {
    expect(splitUniversalTip(100)).toMatchObject({ recipient: 85, platform: 10, charity: 5 });
    expect(splitUniversalTip(1)).toMatchObject({ recipient: 0, platform: 0, charity: 1 });
    expect(splitDateRaffleTicket(500)).toMatchObject({ charity: 250, host: 200, platform: 50 });
  });

  it("draws a provably fair raffle winner from SHA-256 seeds", () => {
    const serverSeed = "a".repeat(64);
    const first = drawProvablyFairWinner({ serverSeed, clientSeed: "client", entryIds: [11, 22, 33] });
    const second = drawProvablyFairWinner({ serverSeed, clientSeed: "client", entryIds: [11, 22, 33] });
    expect(first.winnerEntryId).toBe(second.winnerEntryId);
    expect(first.serverSeedHash).toBe(hashServerSeed(serverSeed));
    expect(first.digest).toHaveLength(64);
  });

  it("records a sandbox tip on the ledger split", async () => {
    await seedUser(71001);
    await seedUser(71002);
    await creditSandboxAmount(71001, 200, "sandboxStarterGrant", "sprint71-tip");
    const result = await sendUniversalTip({
      senderId: 71001,
      recipientId: 71002,
      amount: 100,
      surface: "social-post",
      targetId: "1",
      giftBadge: "Rose",
    });
    expect(result.success, "message" in result ? result.message : "").toBe(true);
    if (result.success) {
      expect(result.split).toMatchObject({ recipient: 85, platform: 10, charity: 5 });
    }
    const margin = await getTipMarginSummary();
    expect(margin.gross).toBeGreaterThanOrEqual(100);
  });

  it("supports private inbox burn-after-reading and WebRTC signaling", async () => {
    await seedUser(71011);
    await seedUser(71012);
    const thread = await ensureThread(71011, 71012);
    expect(thread.success).toBe(true);
    if (!thread.success) return;
    const sent = await sendInboxMessage({
      senderId: 71011,
      threadId: thread.thread.id,
      content: "secret hello",
      burnAfterReading: true,
    });
    expect(sent.success, "message" in sent ? sent.message : "").toBe(true);
    const before = await listMessages(71012, thread.thread.id);
    expect(before.some((message) => message.content === "secret hello")).toBe(true);
    await markInboxRead(71012, thread.thread.id);
    const after = await listMessages(71012, thread.thread.id);
    expect(after.some((message) => message.content === "secret hello")).toBe(false);

    const call = await startCall({ callerId: 71011, calleeId: 71012, media: "video" });
    expect(call.success).toBe(true);
    if (!call.success) return;
    await postCallSignal({ userId: 71011, callId: call.call.id, kind: "offer", payload: "{\"type\":\"offer\"}" });
    const signals = await listCallSignals(71012, call.call.id, 0);
    expect(signals.success).toBe(true);
    expect(signals.signals.some((item) => item.kind === "offer")).toBe(true);
  });

  it("matches dating likes and runs a 500 SKY444T charity raffle", async () => {
    const hostId = 72021;
    const guestId = 72022;
    await seedUser(hostId);
    await seedUser(guestId);
    await upsertDatingProfile(hostId, {
      handle: "host",
      bio: "Coffee and code",
      interests: "pgp",
      vibeTags: "calm",
      city: "Remote",
      remoteOk: true,
      lookingFor: "friends",
      optedIn: true,
      ageConfirmed: true,
    });
    await upsertDatingProfile(guestId, {
      handle: "guest",
      bio: "Boards and school",
      interests: "charity",
      vibeTags: "curious",
      city: "Remote",
      remoteOk: true,
      lookingFor: "friends",
      optedIn: true,
      ageConfirmed: true,
    });
    await likeDatingProfile(hostId, guestId);
    const matched = await likeDatingProfile(guestId, hostId);
    expect(matched.success, "message" in matched ? matched.message : "").toBe(true);
    if (matched.success) expect(matched.matched).toBe(true);

    const raffle = await createDateRaffle({
      hostUserId: hostId,
      title: "Charity coffee",
      experience: "Virtual coffee",
      ticketPrice: 500,
    });
    expect(raffle.success, "message" in raffle ? raffle.message : "").toBe(true);
    if (!raffle.success) return;
    await creditSandboxAmount(guestId, 1000, "sandboxStarterGrant", "sprint71-raffle");
    const entered = await enterDateRaffle(guestId, raffle.raffle.id);
    expect(entered.success, "message" in entered ? entered.message : "").toBe(true);
    if (entered.success) expect(entered.split).toMatchObject({ charity: 250, host: 200, platform: 50 });
    const drawn = await drawDateRaffle(hostId, raffle.raffle.id, "public-client-seed");
    expect(drawn.success, "message" in drawn ? drawn.message : "").toBe(true);
    if (drawn.success) expect(drawn.winnerUserId).toBe(guestId);
  });
});
