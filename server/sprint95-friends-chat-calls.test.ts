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
    rateLimiter.reset("98101", "api:friend.request");
    rateLimiter.reset("98111", "api:friend.request");
  });

  it("sends, accepts, and unfriends", async () => {
    await seedUser(98101, "alice98101");
    await seedUser(98102, "bob98102");
    const sent = await sendFriendRequest(98101, 98102);
    expect(sent.success).toBe(true);
    if (!sent.success) return;
    const incoming = await listFriendRequests(98102);
    expect(incoming.incoming.some((row) => row.id === sent.request.id)).toBe(true);
    const accepted = await acceptFriendRequest(98102, sent.request.id);
    expect(accepted.success).toBe(true);
    expect(await areFriends(98101, 98102)).toBe(true);
    expect((await listFriends(98101)).some((friend) => friend.id === 98102)).toBe(true);
    await unfriend(98101, 98102);
    expect(await areFriends(98101, 98102)).toBe(false);
  });

  it("declines and cancels friend requests", async () => {
    await seedUser(98111, "cara98111");
    await seedUser(98112, "drew98112");
    const first = await sendFriendRequest(98111, 98112);
    expect(first.success).toBe(true);
    if (!first.success) return;
    expect((await declineFriendRequest(98112, first.request.id)).success).toBe(true);
    const second = await sendFriendRequest(98112, 98111);
    expect(second.success).toBe(true);
    if (!second.success) return;
    expect((await cancelFriendRequest(98112, second.request.id)).success).toBe(true);
  });

  it("blocks friend requests and calls", async () => {
    await seedUser(98121, "erin98121");
    await seedUser(98122, "finn98122");
    rememberBlockForTests(98122, 98121);
    const request = await sendFriendRequest(98121, 98122);
    expect(request.success).toBe(false);
    const call = await startCall({ callerId: 98121, calleeId: 98122, media: "audio" });
    expect(call.success).toBe(false);
  });

  it("enforces friend request rate limits", async () => {
    await seedUser(98131, "gia98131");
    let limited = false;
    for (let i = 0; i < 40; i += 1) {
      await seedUser(98200 + i, `peer${98200 + i}`);
      const sent = await sendFriendRequest(98131, 98200 + i);
      if (!sent.success && "message" in sent && /rate limit/i.test(sent.message)) {
        limited = true;
        break;
      }
    }
    expect(limited).toBe(true);
  });

  it("searches people without exposing emails and resolves invites", async () => {
    await seedUser(98141, "hank98141");
    await seedUser(98142, "iris98142");
    const hits = await searchPeople(98141, "iris98142");
    expect(hits.some((hit) => hit.handle === "iris98142")).toBe(true);
    expect(JSON.stringify(hits)).not.toMatch(/@example|email/i);
    const invite = await getOrCreateInvite(98142);
    const resolved = await resolveInvite(invite.token);
    expect(resolved?.id).toBe(98142);
  });

  it("honors presence privacy", async () => {
    await seedUser(98151, "jade98151");
    await seedUser(98152, "kyle98152");
    const sent = await sendFriendRequest(98151, 98152);
    if (sent.success) await acceptFriendRequest(98152, sent.request.id);
    await heartbeatPresence(98152);
    await setPresencePrivacy(98152, { showOnline: false, showLastSeen: false });
    const friends = await listFriends(98151);
    const kyle = friends.find((friend) => friend.id === 98152);
    expect(kyle?.online).toBe(false);
    expect(kyle?.lastSeenAt).toBeNull();
  });

  it("edits, deletes, pins, and archives a direct message thread", async () => {
    await seedUser(98161, "lana98161");
    await seedUser(98162, "moss98162");
    const thread = await ensureThread(98161, 98162);
    expect(thread.success).toBe(true);
    if (!thread.success) return;
    const body = `editable ${Date.now()}`;
    const sent = await sendInboxMessage({ senderId: 98161, threadId: thread.thread.id, content: body });
    expect(sent.success).toBe(true);
    if (!sent.success) return;
    const edited = await editInboxMessage(98161, sent.message.id, `${body} edited`);
    expect(edited.success, "message" in edited ? edited.message : "").toBe(true);
    const afterEdit = await listMessages(98162, thread.thread.id);
    expect(afterEdit.some((message) => message.content.includes("edited"))).toBe(true);
    expect((await setThreadPinned(98161, thread.thread.id, true)).success).toBe(true);
    expect((await setThreadArchived(98161, thread.thread.id, true)).success).toBe(true);
    expect((await deleteInboxMessage(98161, sent.message.id)).success).toBe(true);
    const afterDelete = await listMessages(98162, thread.thread.id);
    expect(afterDelete.some((message) => message.content === "Message deleted")).toBe(true);
  });

  it("records call history and caps group voice at 4", async () => {
    await seedUser(98171, "nia98171");
    await seedUser(98172, "owen98172");
    const call = await startCall({ callerId: 98171, calleeId: 98172, media: "video" });
    expect(call.success).toBe(true);
    const history = await listCallHistory(98171);
    expect(history.some((row) => row.peerId === 98172)).toBe(true);
    const room = await createGroupRoom({ userId: 98171, name: "mesh-four", vanishSeconds: 0 });
    expect(room.success).toBe(true);
    if (!room.success) return;
    for (const id of [98172, 98173, 98174, 98175]) {
      await seedUser(id, `mesh${id}`);
      await joinGroupRoom({ userId: id, inviteCode: room.room.inviteCode });
    }
    const first = await startPartyCall({ userId: 98171, roomId: room.room.id, media: "audio" });
    expect(first.success).toBe(true);
    await startPartyCall({ userId: 98172, roomId: room.room.id, media: "audio" });
    await startPartyCall({ userId: 98173, roomId: room.room.id, media: "audio" });
    await startPartyCall({ userId: 98174, roomId: room.room.id, media: "audio" });
    const fifth = await startPartyCall({ userId: 98175, roomId: room.room.id, media: "audio" });
    expect(fifth.success).toBe(false);
  });
});
