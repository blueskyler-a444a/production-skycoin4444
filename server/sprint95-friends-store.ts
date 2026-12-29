import { and, desc, eq, like, or } from "drizzle-orm";
import { nanoid } from "nanoid";
import { follows, users } from "../drizzle/schema";
import { friendInvites, friendPresence, friendships, friendRequests } from "../drizzle/schema-extended";
import { SPRINT95_ONLINE_WINDOW_MS, friendInvitePath } from "@shared/sprint95";
import { getDb, searchUsers } from "./db";
import { checkMessagingRate, messagingBlocked } from "./sprint95-safety";
import { broadcastMessagingEvent } from "./sprint95-realtime";

type RequestRow = {
  id: number;
  fromUserId: number;
  toUserId: number;
  status: string;
  createdAt: Date;
  updatedAt: Date;
};
type FriendshipRow = { id: number; userLowId: number; userHighId: number; createdAt: Date };
type InviteRow = { id: number; userId: number; token: string; createdAt: Date };
type PresenceRow = { userId: number; lastSeenAt: Date; showOnline: boolean; showLastSeen: boolean };

const memory = {
  nextRequestId: 1,
  nextFriendshipId: 1,
  nextInviteId: 1,
  requests: [] as RequestRow[],
  friendships: [] as FriendshipRow[],
  invites: [] as InviteRow[],
  presence: [] as PresenceRow[],
};

function pairIds(a: number, b: number) {
  return a < b ? { low: a, high: b } : { low: b, high: a };
}

async function withDb<T>(fn: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>, fallback: T): Promise<T> {
  try {
    const db = await getDb();
    if (!db) return fallback;
    return await fn(db);
  } catch {
    return fallback;
  }
}

function readInsertId(result: unknown) {
  if (!result) return 0;
  if (Array.isArray(result)) return Number((result[0] as { insertId?: number } | undefined)?.insertId ?? 0);
  return Number((result as { insertId?: number }).insertId ?? 0);
}

export function resetFriendsMemoryForTests() {
  memory.nextRequestId = 1;
  memory.nextFriendshipId = 1;
  memory.nextInviteId = 1;
  memory.requests = [];
  memory.friendships = [];
  memory.invites = [];
  memory.presence = [];
}

async function publicProfile(userId: number) {
  return withDb(async (db) => {
    const [row] = await db.select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      name: users.name,
      bio: users.bio,
      avatar: users.avatar,
    }).from(users).where(eq(users.id, userId)).limit(1);
    if (!row) return { id: userId, handle: `user-${userId}`, displayName: `user-${userId}`, bio: "", avatar: null as string | null };
    return {
      id: row.id,
      handle: row.username || `user-${row.id}`,
      displayName: row.displayName || row.username || row.name || `user-${row.id}`,
      bio: row.bio ?? "",
      avatar: row.avatar ?? null,
    };
  }, { id: userId, handle: `user-${userId}`, displayName: `user-${userId}`, bio: "", avatar: null as string | null });
}

async function notifyFriend(userId: number, title: string, body: string) {
  try {
    const growth = await import("./growth-store");
    await growth.pushNotification({ userId, kind: "friendRequest", title, body, href: "/friends" });
  } catch {
    // Activity inbox stays optional if growth tables are unavailable.
  }
}

async function ensureFollow(followerId: number, followingId: number) {
  await withDb(async (db) => {
    const [existing] = await db.select({ id: follows.id }).from(follows).where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId))).limit(1);
    if (!existing) await db.insert(follows).values({ followerId, followingId });
    return true;
  }, true);
}

export async function areFriends(a: number, b: number) {
  if (a === b) return false;
  const { low, high } = pairIds(a, b);
  const dbHit = await withDb(async (db) => {
    const [row] = await db.select({ id: friendships.id }).from(friendships).where(and(eq(friendships.userLowId, low), eq(friendships.userHighId, high))).limit(1);
    return Boolean(row);
  }, false);
  if (dbHit) return true;
  if (memory.friendships.some((row) => row.userLowId === low && row.userHighId === high)) return true;
  return withDb(async (db) => {
    const [ab] = await db.select({ id: follows.id }).from(follows).where(and(eq(follows.followerId, a), eq(follows.followingId, b))).limit(1);
    const [ba] = await db.select({ id: follows.id }).from(follows).where(and(eq(follows.followerId, b), eq(follows.followingId, a))).limit(1);
    return Boolean(ab && ba);
  }, false);
}

async function addFriendship(a: number, b: number) {
  const { low, high } = pairIds(a, b);
  if (!memory.friendships.some((row) => row.userLowId === low && row.userHighId === high)) {
    memory.friendships.push({ id: memory.nextFriendshipId++, userLowId: low, userHighId: high, createdAt: new Date() });
  }
  await withDb(async (db) => {
    const [existing] = await db.select({ id: friendships.id }).from(friendships).where(and(eq(friendships.userLowId, low), eq(friendships.userHighId, high))).limit(1);
    if (!existing) await db.insert(friendships).values({ userLowId: low, userHighId: high });
    return true;
  }, true);
  await ensureFollow(a, b);
  await ensureFollow(b, a);
}

export async function sendFriendRequest(fromUserId: number, toUserId: number) {
  const rate = checkMessagingRate(fromUserId, "api:friend.request");
  if (!rate.allowed) return { success: false as const, message: "Friend request rate limit exceeded." };
  if (fromUserId === toUserId) return { success: false as const, message: "You cannot friend yourself." };
  if (await messagingBlocked(fromUserId, toUserId)) return { success: false as const, message: "Cannot send a friend request because of a block." };
  if (await areFriends(fromUserId, toUserId)) return { success: false as const, message: "You are already friends." };
  const reverse = await findRequest(toUserId, fromUserId);
  if (reverse?.status === "pending") {
    const accepted = await acceptFriendRequest(fromUserId, reverse.id);
    if (!accepted.success) return accepted;
    return { success: true as const, request: reverse, reused: true };
  }
  const existing = await findRequest(fromUserId, toUserId);
  if (existing?.status === "pending") return { success: true as const, request: existing, reused: true };
  const row: RequestRow = {
    id: memory.nextRequestId++,
    fromUserId,
    toUserId,
    status: "pending",
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  memory.requests = memory.requests.filter((item) => !(item.fromUserId === fromUserId && item.toUserId === toUserId));
  memory.requests.push(row);
  const dbId = await withDb(async (db) => {
    const inserted = await db.insert(friendRequests).values({ fromUserId, toUserId, status: "pending" }).onDuplicateKeyUpdate({ set: { status: "pending" } });
    return readInsertId(inserted) || row.id;
  }, row.id);
  row.id = dbId || row.id;
  const from = await publicProfile(fromUserId);
  await notifyFriend(toUserId, "New friend request", `${from.displayName} sent you a friend request.`);
  broadcastMessagingEvent([fromUserId, toUserId], { type: "friend", requestId: row.id, status: "pending" });
  return { success: true as const, request: row, reused: false };
}

async function findRequest(fromUserId: number, toUserId: number) {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(friendRequests).where(and(eq(friendRequests.fromUserId, fromUserId), eq(friendRequests.toUserId, toUserId))).limit(1);
    return row ?? null;
  }, null as RequestRow | null);
  return dbRow ?? memory.requests.find((row) => row.fromUserId === fromUserId && row.toUserId === toUserId) ?? null;
}

async function loadRequest(requestId: number) {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(friendRequests).where(eq(friendRequests.id, requestId)).limit(1);
    return row ?? null;
  }, null as RequestRow | null);
  return dbRow ?? memory.requests.find((row) => row.id === requestId) ?? null;
}

async function setRequestStatus(requestId: number, status: string) {
  const mem = memory.requests.find((row) => row.id === requestId);
  if (mem) {
    mem.status = status;
    mem.updatedAt = new Date();
  }
  await withDb(async (db) => {
    await db.update(friendRequests).set({ status }).where(eq(friendRequests.id, requestId));
    return true;
  }, true);
}

export async function acceptFriendRequest(userId: number, requestId: number) {
  const request = await loadRequest(requestId);
  if (!request || request.toUserId !== userId) return { success: false as const, message: "Friend request not found." };
  if (request.status !== "pending") return { success: false as const, message: "That request is no longer pending." };
  if (await messagingBlocked(request.fromUserId, request.toUserId)) return { success: false as const, message: "Cannot accept because of a block." };
  await setRequestStatus(requestId, "accepted");
  await addFriendship(request.fromUserId, request.toUserId);
  try {
    const inbox = await import("./private-inbox-store");
    const thread = await inbox.ensureThread(request.fromUserId, request.toUserId);
    if (thread.success) await inbox.respondToConversationRequest(userId, thread.thread.id, true);
  } catch {
    // Friendship still stands if the inbox thread cannot be opened.
  }
  const accepter = await publicProfile(userId);
  await notifyFriend(request.fromUserId, "Friend request accepted", `${accepter.displayName} accepted your friend request.`);
  broadcastMessagingEvent([request.fromUserId, request.toUserId], { type: "friend", requestId, status: "accepted" });
  return { success: true as const };
}

export async function declineFriendRequest(userId: number, requestId: number) {
  const request = await loadRequest(requestId);
  if (!request || request.toUserId !== userId) return { success: false as const, message: "Friend request not found." };
  await setRequestStatus(requestId, "declined");
  broadcastMessagingEvent([request.fromUserId, request.toUserId], { type: "friend", requestId, status: "declined" });
  return { success: true as const };
}

export async function cancelFriendRequest(userId: number, requestId: number) {
  const request = await loadRequest(requestId);
  if (!request || request.fromUserId !== userId) return { success: false as const, message: "Friend request not found." };
  await setRequestStatus(requestId, "cancelled");
  broadcastMessagingEvent([request.fromUserId, request.toUserId], { type: "friend", requestId, status: "cancelled" });
  return { success: true as const };
}

export async function unfriend(userId: number, peerId: number) {
  const { low, high } = pairIds(userId, peerId);
  memory.friendships = memory.friendships.filter((row) => !(row.userLowId === low && row.userHighId === high));
  await withDb(async (db) => {
    await db.delete(friendships).where(and(eq(friendships.userLowId, low), eq(friendships.userHighId, high)));
    await db.delete(follows).where(or(
      and(eq(follows.followerId, userId), eq(follows.followingId, peerId)),
      and(eq(follows.followerId, peerId), eq(follows.followingId, userId)),
    ));
    return true;
  }, true);
  broadcastMessagingEvent([userId, peerId], { type: "friend", status: "unfriended" });
  return { success: true as const };
}

async function decoratePerson(viewerId: number, userId: number) {
  const profile = await publicProfile(userId);
  const presence = await getPresenceForViewer(viewerId, userId);
  return { ...profile, ...presence };
}

export async function listFriends(userId: number) {
  const dbRows = await withDb(async (db) => {
    return db.select().from(friendships).where(or(eq(friendships.userLowId, userId), eq(friendships.userHighId, userId)));
  }, [] as FriendshipRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.friendships.filter((row) => row.userLowId === userId || row.userHighId === userId);
  const friends = [];
  for (const row of rows) {
    const peerId = row.userLowId === userId ? row.userHighId : row.userLowId;
    if (await messagingBlocked(userId, peerId)) continue;
    friends.push(await decoratePerson(userId, peerId));
  }
  return friends;
}

export async function listFriendRequests(userId: number) {
  const dbRows = await withDb(async (db) => db.select().from(friendRequests).where(eq(friendRequests.status, "pending")).orderBy(desc(friendRequests.createdAt)), [] as RequestRow[]);
  const rows = (dbRows.length > 0 ? dbRows : memory.requests).filter((row) => row.status === "pending" && (row.fromUserId === userId || row.toUserId === userId));
  const incoming = [];
  const outgoing = [];
  for (const row of rows) {
    if (row.toUserId === userId) incoming.push({ ...row, person: await decoratePerson(userId, row.fromUserId) });
    if (row.fromUserId === userId) outgoing.push({ ...row, person: await decoratePerson(userId, row.toUserId) });
  }
  return { incoming, outgoing };
}

export async function searchPeople(userId: number, query: string) {
  const rate = checkMessagingRate(userId, "api:friend.search");
  if (!rate.allowed) return [];
  const q = query.trim().replace(/^@/, "").slice(0, 50);
  if (q.length < 2) return [];
  const dbRows = await withDb(async (db) => {
    return db.select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      name: users.name,
      bio: users.bio,
      avatar: users.avatar,
    }).from(users).where(or(like(users.username, `%${q}%`), like(users.displayName, `%${q}%`), like(users.name, `%${q}%`))).limit(20);
  }, [] as Array<{ id: number; username: string | null; displayName: string | null; name: string | null; bio: string | null; avatar: string | null }>);
  const fallback = dbRows.length > 0 ? dbRows : (await searchUsers(q, 20)).map((row) => ({
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    name: row.name,
    bio: row.bio,
    avatar: row.avatar,
  }));
  const results = [];
  for (const row of fallback) {
    if (row.id === userId) continue;
    if (await messagingBlocked(userId, row.id)) continue;
    results.push({
      id: row.id,
      handle: row.username || `user-${row.id}`,
      displayName: row.displayName || row.username || row.name || `user-${row.id}`,
      bio: row.bio ?? "",
      avatar: row.avatar ?? null,
      friends: await areFriends(userId, row.id),
      ...(await getPresenceForViewer(userId, row.id)),
    });
  }
  return results;
}

function interestTokens(bio: string) {
  return new Set(bio.toLowerCase().split(/[^a-z0-9]+/).filter((token) => token.length >= 4));
}

export async function suggestFriends(userId: number, limit = 12) {
  const friends = await listFriends(userId);
  const friendIds = new Set(friends.map((friend) => friend.id));
  const me = await publicProfile(userId);
  const myInterests = interestTokens(me.bio);
  const scores = new Map<number, { score: number; reason: string }>();
  for (const friend of friends) {
    const theirFriends = await listFriends(friend.id);
    for (const mutual of theirFriends) {
      if (mutual.id === userId || friendIds.has(mutual.id)) continue;
      const current = scores.get(mutual.id) ?? { score: 0, reason: "Mutual friends" };
      current.score += 3;
      current.reason = "Mutual friends";
      scores.set(mutual.id, current);
    }
  }
  const candidates = await withDb(async (db) => {
    return db.select({ id: users.id, bio: users.bio }).from(users).limit(80);
  }, [] as Array<{ id: number; bio: string | null }>);
  for (const candidate of candidates) {
    if (candidate.id === userId || friendIds.has(candidate.id)) continue;
    const shared = [...interestTokens(candidate.bio ?? "")].filter((token) => myInterests.has(token));
    if (shared.length === 0) continue;
    const current = scores.get(candidate.id) ?? { score: 0, reason: "Shared interests" };
    current.score += shared.length;
    if (current.reason !== "Mutual friends") current.reason = "Shared interests";
    scores.set(candidate.id, current);
  }
  const ranked = [...scores.entries()].sort((a, b) => b[1].score - a[1].score).slice(0, limit);
  const suggestions = [];
  for (const [id, meta] of ranked) {
    if (await messagingBlocked(userId, id)) continue;
    suggestions.push({ ...(await decoratePerson(userId, id)), reason: meta.reason, score: meta.score });
  }
  return suggestions;
}

export async function getOrCreateInvite(userId: number) {
  const existing = await withDb(async (db) => {
    const [row] = await db.select().from(friendInvites).where(eq(friendInvites.userId, userId)).limit(1);
    return row ?? null;
  }, null as InviteRow | null) ?? memory.invites.find((row) => row.userId === userId) ?? null;
  if (existing) return { token: existing.token, path: friendInvitePath(existing.token) };
  const token = nanoid(16);
  const row = { id: memory.nextInviteId++, userId, token, createdAt: new Date() };
  memory.invites.push(row);
  await withDb(async (db) => {
    await db.insert(friendInvites).values({ userId, token });
    return true;
  }, true);
  return { token, path: friendInvitePath(token) };
}

export async function resolveInvite(token: string) {
  const clean = token.trim().slice(0, 32);
  const row = await withDb(async (db) => {
    const [found] = await db.select().from(friendInvites).where(eq(friendInvites.token, clean)).limit(1);
    return found ?? null;
  }, null as InviteRow | null) ?? memory.invites.find((item) => item.token === clean) ?? null;
  if (!row) return null;
  return publicProfile(row.userId);
}

export async function heartbeatPresence(userId: number) {
  const now = new Date();
  const existing = memory.presence.find((row) => row.userId === userId);
  if (existing) existing.lastSeenAt = now;
  else memory.presence.push({ userId, lastSeenAt: now, showOnline: true, showLastSeen: true });
  await withDb(async (db) => {
    await db.insert(friendPresence).values({ userId, lastSeenAt: now }).onDuplicateKeyUpdate({ set: { lastSeenAt: now } });
    return true;
  }, true);
  return { success: true as const };
}

export async function setPresencePrivacy(userId: number, input: { showOnline?: boolean; showLastSeen?: boolean }) {
  const existing = memory.presence.find((row) => row.userId === userId) ?? { userId, lastSeenAt: new Date(), showOnline: true, showLastSeen: true };
  if (input.showOnline !== undefined) existing.showOnline = input.showOnline;
  if (input.showLastSeen !== undefined) existing.showLastSeen = input.showLastSeen;
  if (!memory.presence.includes(existing)) memory.presence.push(existing);
  await withDb(async (db) => {
    await db.insert(friendPresence).values({
      userId,
      lastSeenAt: existing.lastSeenAt,
      showOnline: existing.showOnline,
      showLastSeen: existing.showLastSeen,
    }).onDuplicateKeyUpdate({ set: { showOnline: existing.showOnline, showLastSeen: existing.showLastSeen } });
    return true;
  }, true);
  return { success: true as const, showOnline: existing.showOnline, showLastSeen: existing.showLastSeen };
}

export async function getPresencePrivacy(userId: number) {
  const row = await loadPresence(userId);
  return { showOnline: row?.showOnline ?? true, showLastSeen: row?.showLastSeen ?? true };
}

async function loadPresence(userId: number) {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(friendPresence).where(eq(friendPresence.userId, userId)).limit(1);
    return row ?? null;
  }, null as PresenceRow | null);
  return dbRow ?? memory.presence.find((row) => row.userId === userId) ?? null;
}

export async function getPresenceForViewer(viewerId: number, targetId: number) {
  const row = await loadPresence(targetId);
  if (!row) return { online: false, lastSeenAt: null as string | null, presenceLabel: "Offline" };
  const friends = viewerId === targetId || await areFriends(viewerId, targetId);
  if (!friends) return { online: false, lastSeenAt: null as string | null, presenceLabel: "" };
  const age = Date.now() - new Date(row.lastSeenAt).getTime();
  const online = Boolean(row.showOnline) && age <= SPRINT95_ONLINE_WINDOW_MS;
  const lastSeenAt = row.showLastSeen ? new Date(row.lastSeenAt).toISOString() : null;
  return {
    online,
    lastSeenAt,
    presenceLabel: online ? "Online" : lastSeenAt ? `Last seen ${new Date(lastSeenAt).toLocaleString()}` : "Offline",
  };
}
