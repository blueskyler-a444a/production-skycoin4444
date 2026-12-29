import { afterEach, describe, expect, it } from "vitest";
import {
  acceptFriendRequest,
  areFriends,
  cancelFriendRequest,
  declineFriendRequest,
  getOrCreateInvite,
  heartbeatPresence,
  listFriendRequests,
  listFriends,
  resetFriendsMemoryForTests,
  resolveInvite,
  searchPeople,
  sendFriendRequest,
  setPresencePrivacy,
  unfriend,
} from "./sprint95-friends-store";
import {
  deleteInboxMessage,
  editInboxMessage,
  ensureThread,
  listCallHistory,
  listMessages,
  resetPrivateInboxMemoryForTests,
  sendInboxMessage,
  setThreadArchived,
  setThreadPinned,
  startCall,
} from "./private-inbox-store";
import { rememberBlockForTests, resetSprint95SafetyMemoryForTests } from "./sprint95-safety";
import { createGroupRoom, joinGroupRoom, resetMessaging2MemoryForTests, startPartyCall } from "./sprint81-messaging-store";
import { rateLimiter } from "./scaling-config";
import { getDb } from "./db";
import { users } from "../drizzle/schema";

async function seedUser(id: number, username: string) {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({ id, openId: `friends-${id}`, name: username, username, displayName: username, bio: "sky builders" });
  } catch {
    // Unique collisions are fine on reruns.
  }
}

describe("Sprint 95 friends, chat extras, and calling", () => {
  afterEach(() => {
    resetFriendsMemoryForTests();
    resetPrivateInboxMemoryForTests();
    resetSprint95SafetyMemoryForTests();
    resetMessaging2MemoryForTests();
    rateLimiter.reset("96001", "api:friend.request");
    rateLimiter.reset("96011", "api:friend.request");
  });

  it("sends, accepts, and unfriends", async () => {
    await seedUser(96001, "alice96001");
    await seedUser(96002, "bob96002");
    const sent = await sendFriendRequest(96001, 96002);
    expect(sent.success).toBe(true);
    if (!sent.success) return;
    const incoming = await listFriendRequests(96002);
    expect(incoming.incoming.some((row) => row.id === sent.request.id)).toBe(true);
    const accepted = await acceptFriendRequest(96002, sent.request.id);
    expect(accepted.success).toBe(true);
    expect(await areFriends(96001, 96002)).toBe(true);
    expect((await listFriends(96001)).some((friend) => friend.id === 96002)).toBe(true);
    await unfriend(96001, 96002);
    expect(await areFriends(96001, 96002)).toBe(false);
  });

  it("declines and cancels friend requests", async () => {
    await seedUser(96011, "cara96011");
    await seedUser(96012, "drew96012");
    const first = await sendFriendRequest(96011, 96012);
    expect(first.success).toBe(true);
    if (!first.success) return;
    expect((await declineFriendRequest(96012, first.request.id)).success).toBe(true);
    const second = await sendFriendRequest(96012, 96011);
    expect(second.success).toBe(true);
    if (!second.success) return;
    expect((await cancelFriendRequest(96012, second.request.id)).success).toBe(true);
  });

  it("blocks friend requests and calls", async () => {
    await seedUser(96021, "erin96021");
    await seedUser(96022, "finn96022");
    rememberBlockForTests(96022, 96021);
    const request = await sendFriendRequest(96021, 96022);
    expect(request.success).toBe(false);
    const call = await startCall({ callerId: 96021, calleeId: 96022, media: "audio" });
    expect(call.success).toBe(false);
  });

  it("enforces friend request rate limits", async () => {
    await seedUser(96031, "gia96031");
    let limited = false;
    for (let i = 0; i < 40; i += 1) {
      await seedUser(96100 + i, `peer${96100 + i}`);
      const sent = await sendFriendRequest(96031, 96100 + i);
      if (!sent.success && "message" in sent && /rate limit/i.test(sent.message)) {
        limited = true;
        break;
      }
    }
    expect(limited).toBe(true);
  });

  it("searches people without exposing emails and resolves invites", async () => {
    await seedUser(96041, "hank96041");
    await seedUser(96042, "iris96042");
    const hits = await searchPeople(96041, "iris96042");
    expect(hits.some((hit) => hit.handle === "iris96042")).toBe(true);
    expect(JSON.stringify(hits)).not.toMatch(/@example|email/i);
    const invite = await getOrCreateInvite(96042);
    const resolved = await resolveInvite(invite.token);
    expect(resolved?.id).toBe(96042);
  });

  it("honors presence privacy", async () => {
    await seedUser(96051, "jade96051");
    await seedUser(96052, "kyle96052");
    const sent = await sendFriendRequest(96051, 96052);
    if (sent.success) await acceptFriendRequest(96052, sent.request.id);
    await heartbeatPresence(96052);
    await setPresencePrivacy(96052, { showOnline: false, showLastSeen: false });
    const friends = await listFriends(96051);
    const kyle = friends.find((friend) => friend.id === 96052);
    expect(kyle?.online).toBe(false);
    expect(kyle?.lastSeenAt).toBeNull();
  });

  it("edits, deletes, pins, and archives a direct message thread", async () => {
    await seedUser(96061, "lana96061");
    await seedUser(96062, "moss96062");
    const thread = await ensureThread(96061, 96062);
    expect(thread.success).toBe(true);
    if (!thread.success) return;
    const body = `editable ${Date.now()}`;
    const sent = await sendInboxMessage({ senderId: 96061, threadId: thread.thread.id, content: body });
    expect(sent.success).toBe(true);
    if (!sent.success) return;
    const edited = await editInboxMessage(96061, sent.message.id, `${body} edited`);
    expect(edited.success, "message" in edited ? edited.message : "").toBe(true);
    const afterEdit = await listMessages(96062, thread.thread.id);
    expect(afterEdit.some((message) => message.content.includes("edited"))).toBe(true);
    expect((await setThreadPinned(96061, thread.thread.id, true)).success).toBe(true);
    expect((await setThreadArchived(96061, thread.thread.id, true)).success).toBe(true);
    expect((await deleteInboxMessage(96061, sent.message.id)).success).toBe(true);
    const afterDelete = await listMessages(96062, thread.thread.id);
    expect(afterDelete.some((message) => message.content === "Message deleted")).toBe(true);
  });

  it("records call history and caps group voice at 4", async () => {
    await seedUser(96071, "nia96071");
    await seedUser(96072, "owen96072");
    const call = await startCall({ callerId: 96071, calleeId: 96072, media: "video" });
    expect(call.success).toBe(true);
    const history = await listCallHistory(96071);
    expect(history.some((row) => row.peerId === 96072)).toBe(true);
    const room = await createGroupRoom({ userId: 96071, name: "mesh-four", vanishSeconds: 0 });
    expect(room.success).toBe(true);
    if (!room.success) return;
    for (const id of [96072, 96073, 96074, 96075]) {
      await seedUser(id, `mesh${id}`);
      await joinGroupRoom({ userId: id, inviteCode: room.room.inviteCode });
    }
    const first = await startPartyCall({ userId: 96071, roomId: room.room.id, media: "audio" });
    expect(first.success).toBe(true);
    await startPartyCall({ userId: 96072, roomId: room.room.id, media: "audio" });
    await startPartyCall({ userId: 96073, roomId: room.room.id, media: "audio" });
    await startPartyCall({ userId: 96074, roomId: room.room.id, media: "audio" });
    const fifth = await startPartyCall({ userId: 96075, roomId: room.room.id, media: "audio" });
    expect(fifth.success).toBe(false);
  });
});
