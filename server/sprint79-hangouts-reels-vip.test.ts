import { beforeEach, describe, expect, it } from "vitest";
import {
  jukeboxScore,
  orderJukeboxQueue,
  sanitizeJukeboxTitle,
  sanitizeJukeboxUrl,
  splitHangoutTip,
  splitJukeboxTip,
  splitVipPass,
} from "@shared/hangouts";
import {
  addReelComment,
  bumpJukeboxItem,
  configureVipClub,
  createHangoutRoom,
  getJukeboxState,
  joinHangoutRoom,
  joinVipClub,
  listHangoutRooms,
  listVipFeed,
  raiseHangoutHand,
  resetSprint79MemoryForTests,
  sendHangoutChat,
  sendHangoutReaction,
  tipHangoutRoom,
  tipJukeboxQueue,
  tipReelExplosion,
  upvoteJukeboxItem,
} from "./sprint79-store";
import { creditSandboxAmount } from "./ecosystem-pillars-store";
import { getDb } from "./db";
import { users } from "../drizzle/schema";

async function seedUser(id: number) {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({ id, openId: `sprint79-${id}`, name: `sprint79-${id}`, username: `s79${id}` });
  } catch {
    // Unique id/openId collisions are fine on reruns.
  }
}

describe("Sprint 79 hangouts, SkyReels, jukebox, and VIP clubs", () => {
  beforeEach(() => {
    resetSprint79MemoryForTests();
  });

  it("splits hangout and reel tips 85/10/5, VIP passes 90/10, and charity jukebox 90/10", () => {
    expect(splitHangoutTip(100)).toMatchObject({ recipient: 85, platform: 10, charity: 5 });
    expect(splitHangoutTip(5)).toMatchObject({ recipient: 4, platform: 0, charity: 1 });
    expect(splitVipPass(50)).toMatchObject({ creator: 45, charity: 5 });
    expect(splitJukeboxTip(100, "creator")).toMatchObject({ recipient: 85, platform: 10, charity: 5 });
    expect(splitJukeboxTip(100, "charity")).toMatchObject({ charity: 90, platform: 10, recipient: 0 });
  });

  it("sanitizes jukebox titles and rejects unsafe URLs", () => {
    expect(sanitizeJukeboxTitle("<b>Night Loop</b>")).toBe("Night Loop");
    expect(sanitizeJukeboxUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeJukeboxUrl("http://youtube.com/watch?v=abc")).toBeNull();
    expect(sanitizeJukeboxUrl("https://www.youtube.com/watch?v=jfKfPfyJRdk")).toContain("youtube.com");
    expect(sanitizeJukeboxUrl("lofi://sky-pad")).toBe("lofi://sky-pad");
  });

  it("orders the jukebox by bump, then score, then arrival", () => {
    expect(jukeboxScore(2, 5)).toBe(7);
    const ordered = orderJukeboxQueue([
      { id: 1, score: 9, createdAt: 1, status: "playing" as const },
      { id: 2, score: 3, createdAt: 2, status: "queued" as const },
      { id: 3, score: 8, createdAt: 3, status: "queued" as const, bumped: true },
      { id: 4, score: 8, createdAt: 1, status: "queued" as const },
    ]);
    expect(ordered.map((item) => item.id)).toEqual([1, 3, 4, 2]);
  });

  it("creates a room, joins as listener, and raises a hand onto a speaker seat", async () => {
    await seedUser(79001);
    const created = await createHangoutRoom({
      hostUserId: 79001,
      hostName: "Host79",
      title: "Sprint 79 Lab",
      topic: "Raise a hand",
      category: "Chill",
    });
    expect(created.success).toBe(true);
    if (!created.success) return;
    await seedUser(79002);
    const joined = await joinHangoutRoom({ roomId: created.room.id, userId: 79002, displayName: "Listener" });
    expect(joined.success).toBe(true);
    if (!joined.success) return;
    expect(joined.member.role).toBe("listener");
    const raised = await raiseHangoutHand(created.room.id, 79002);
    expect(raised.success).toBe(true);
    if (!raised.success) return;
    expect(raised.promoted).toBe(true);
    expect(raised.member.role).toBe("speaker");
    const chat = await sendHangoutChat(created.room.id, 79002, "hello hangout");
    expect(chat.success).toBe(true);
    const reaction = await sendHangoutReaction(created.room.id, 79002, "🔥");
    expect(reaction.success).toBe(true);
  });

  it("blocks Litty hangouts until 21+ is confirmed", async () => {
    const listed = await listHangoutRooms("Litty Lounge 21+");
    const room = listed.rooms[0];
    expect(room?.ageGated).toBe(true);
    await seedUser(79003);
    const denied = await joinHangoutRoom({ roomId: room.id, userId: 79003, displayName: "Guest" });
    expect(denied.success).toBe(false);
    const allowed = await joinHangoutRoom({ roomId: room.id, userId: 79003, displayName: "Guest", ageConfirmed: true });
    expect(allowed.success).toBe(true);
  });

  it("records an idempotent hangout tip on the 85/10/5 split", async () => {
    await seedUser(79011);
    await seedUser(79012);
    const created = await createHangoutRoom({
      hostUserId: 79011,
      hostName: "TipHost",
      title: "Tip Room",
      topic: "Tips",
      category: "Music & Jukebox",
    });
    expect(created.success).toBe(true);
    if (!created.success) return;
    await creditSandboxAmount(79012, 200, "sandboxStarterGrant", "sprint79-tip");
    const first = await tipHangoutRoom({ roomId: created.room.id, senderId: 79012, amount: 100, clientRequestId: "tip-100-aaaa" });
    expect(first.success, "message" in first ? first.message : "").toBe(true);
    if (!first.success) return;
    expect(first.split).toMatchObject({ recipient: 85, platform: 10, charity: 5 });
    const second = await tipHangoutRoom({ roomId: created.room.id, senderId: 79012, amount: 100, clientRequestId: "tip-100-aaaa" });
    expect(second.success).toBe(true);
    if (!second.success) return;
    expect(second.idempotent).toBe(true);
  });

  it("fires a SkyReels Tip Explosion with the 85/10/5 split", async () => {
    await seedUser(79021);
    await creditSandboxAmount(79021, 200, "sandboxStarterGrant", "sprint79-reel");
    const result = await tipReelExplosion({
      reelId: "reel-neon-drop",
      senderId: 79021,
      amount: 25,
      clientRequestId: "reel-25-bbbb",
    });
    expect(result.success, "message" in result ? result.message : "").toBe(true);
    if (!result.success) return;
    expect(result.split).toMatchObject({ recipient: 21, platform: 2, charity: 2 });
    expect(result.reel.tipTotal).toBeGreaterThanOrEqual(25);
    const comment = await addReelComment({ reelId: "reel-neon-drop", userId: 79021, displayName: "Fan", body: "glow" });
    expect(comment.success).toBe(true);
  });

  it("queues, upvotes, and bumps jukebox tracks with boost math", async () => {
    await seedUser(79031);
    await creditSandboxAmount(79031, 300, "sandboxStarterGrant", "sprint79-juke");
    const listed = await listHangoutRooms("Music & Jukebox");
    const room = listed.rooms[0];
    const queued = await tipJukeboxQueue({
      roomId: room.id,
      senderId: 79031,
      title: "<i>Queue Me</i>",
      mediaUrl: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
      amount: 5,
      clientRequestId: "queue-cccc-1111",
    });
    expect(queued.success, "message" in queued ? queued.message : "").toBe(true);
    if (!queued.success || !queued.item) return;
    expect(queued.item.title).toBe("Queue Me");
    const voted = await upvoteJukeboxItem(queued.item.id, 79031);
    expect(voted.success).toBe(true);
    const bumped = await bumpJukeboxItem({ itemId: queued.item.id, senderId: 79031, clientRequestId: "bump-dddd-2222" });
    expect(bumped.success).toBe(true);
    const state = await getJukeboxState(room.id);
    expect(state.success).toBe(true);
    if (!state.success) return;
    expect(state.queue[0]?.id).toBe(queued.item.id);
    const replay = await tipJukeboxQueue({
      roomId: room.id,
      senderId: 79031,
      title: "Queue Me",
      mediaUrl: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
      amount: 5,
      clientRequestId: "queue-cccc-1111",
    });
    expect(replay.success).toBe(true);
    if (replay.success) expect(replay.idempotent).toBe(true);
  });

  it("makes VIP Club membership idempotent and gates the lounge feed", async () => {
    await seedUser(79041);
    await seedUser(79042);
    const configured = await configureVipClub({
      creatorId: 79041,
      name: "Neon VIP",
      perks: ["Badge", "Lounge"],
      monthlyPassSky444t: 50,
    });
    expect(configured.success).toBe(true);
    const locked = await listVipFeed(79041, 79042);
    expect(locked.success).toBe(false);
    await creditSandboxAmount(79042, 200, "sandboxStarterGrant", "sprint79-vip");
    const joined = await joinVipClub({ creatorId: 79041, userId: 79042, clientRequestId: "vip-eeee-3333" });
    expect(joined.success, "message" in joined ? joined.message : "").toBe(true);
    if (!joined.success) return;
    expect(joined.split).toMatchObject({ creator: 45, charity: 5 });
    expect(joined.badge).toBe("VIP Supporter");
    const again = await joinVipClub({ creatorId: 79041, userId: 79042, clientRequestId: "vip-ffff-4444" });
    expect(again.success).toBe(true);
    if (again.success) expect(again.alreadyMember).toBe(true);
    const feed = await listVipFeed(79041, 79042);
    expect(feed.success).toBe(true);
  });
});
