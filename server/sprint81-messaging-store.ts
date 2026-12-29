import { and, desc, eq, gt } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import {
  msg2GroupMembers,
  msg2GroupMessages,
  msg2GroupRooms,
  msg2MessageReactions,
  msg2PartyCalls,
  msg2PartySignals,
  msg2Typing,
} from "../drizzle/schema-extended";
import { MSG2_REACTIONS } from "@shared/sprint81-fair";
import { extractFirstHttpUrl, isSprint95Reaction, SPRINT95_PARTY_MAX, SPRINT95_REACTIONS } from "@shared/sprint95";
import { sendInboxMessage } from "./private-inbox-store";
import { checkMessagingRate, guardOutboundText, messagingBlocked } from "./sprint95-safety";
import { broadcastMessagingEvent } from "./sprint95-realtime";
import { sanitizeMessageText } from "@shared/sprint95";

type RoomRow = { id: number; name: string; inviteCode: string; createdBy: number; vanishSeconds: number; createdAt: Date };
type MemberRow = { id: number; roomId: number; userId: number; role: string; muted?: boolean; pinned?: boolean; archived?: boolean; lastReadAt?: Date | null; joinedAt: Date };
type GroupMessageRow = {
  id: number;
  roomId: number;
  senderId: number;
  kind: string;
  content: string;
  voicePayload: string | null;
  durationMs: number | null;
  vanishSeconds: number;
  readAt: Date | null;
  burnedAt: Date | null;
  replyToId?: number | null;
  attachmentUrl?: string | null;
  attachmentMime?: string | null;
  attachmentName?: string | null;
  editedAt?: Date | null;
  deletedAt?: Date | null;
  linkPreviewUrl?: string | null;
  linkPreviewTitle?: string | null;
  createdAt: Date;
};
type ReactionRow = { id: number; scope: string; messageId: number; userId: number; emoji: string; createdAt: Date };
type TypingRow = { scope: string; scopeId: number; userId: number; expiresAt: Date };
type PartyCallRow = { id: string; roomId: number; hostId: number; media: string; status: string; startedAt: Date; endedAt: Date | null };
type PartySignalRow = { id: number; callId: string; senderId: number; targetId: number; kind: string; payload: string; createdAt: Date };

const memory = {
  nextRoomId: 1,
  nextMemberId: 1,
  nextMessageId: 1,
  nextReactionId: 1,
  nextSignalId: 1,
  rooms: [] as RoomRow[],
  members: [] as MemberRow[],
  messages: [] as GroupMessageRow[],
  reactions: [] as ReactionRow[],
  typing: [] as TypingRow[],
  calls: [] as PartyCallRow[],
  signals: [] as PartySignalRow[],
  partyMembers: [] as Array<{ callId: string; userId: number }>,
};

function readInsertId(result: unknown) {
  if (!result) return 0;
  if (Array.isArray(result)) return Number((result[0] as { insertId?: number } | undefined)?.insertId ?? 0);
  return Number((result as { insertId?: number }).insertId ?? 0);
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

async function displayName(userId: number) {
  return withDb(async (db) => {
    const [row] = await db.select({ username: users.username, name: users.name, displayName: users.displayName }).from(users).where(eq(users.id, userId)).limit(1);
    return row?.displayName || row?.username || row?.name || `user-${userId}`;
  }, `user-${userId}`);
}

export async function lookupUserByHandle(handle: string) {
  const clean = handle.trim().replace(/^@/, "").slice(0, 50);
  if (!clean) return null;
  const asId = Number(clean);
  return withDb(async (db) => {
    if (Number.isInteger(asId) && asId > 0) {
      const [byId] = await db.select({ id: users.id, username: users.username, displayName: users.displayName, name: users.name }).from(users).where(eq(users.id, asId)).limit(1);
      if (byId) return byId;
    }
    const [byName] = await db.select({ id: users.id, username: users.username, displayName: users.displayName, name: users.name }).from(users).where(eq(users.username, clean)).limit(1);
    return byName ?? null;
  }, Number.isInteger(asId) && asId > 0 ? { id: asId, username: `user-${asId}`, displayName: `user-${asId}`, name: `user-${asId}` } : null);
}

async function memberOf(roomId: number, userId: number) {
  const dbMember = await withDb(async (db) => {
    const [row] = await db.select().from(msg2GroupMembers).where(and(eq(msg2GroupMembers.roomId, roomId), eq(msg2GroupMembers.userId, userId))).limit(1);
    return row ?? null;
  }, null as MemberRow | null);
  return dbMember ?? memory.members.find((row) => row.roomId === roomId && row.userId === userId) ?? null;
}

async function getRoom(roomId: number) {
  const dbRoom = await withDb(async (db) => {
    const [row] = await db.select().from(msg2GroupRooms).where(eq(msg2GroupRooms.id, roomId)).limit(1);
    return row ?? null;
  }, null as RoomRow | null);
  return dbRoom ?? memory.rooms.find((row) => row.id === roomId) ?? null;
}

export async function createGroupRoom(input: { userId: number; name: string; vanishSeconds?: number }) {
  const name = input.name.trim().slice(0, 80);
  if (name.length < 2) return { success: false as const, message: "Group name needs at least 2 characters." };
  const inviteCode = nanoid(10);
  const vanishSeconds = Math.max(0, Math.min(300, Math.floor(input.vanishSeconds ?? 0)));
  const room: RoomRow = { id: memory.nextRoomId++, name, inviteCode, createdBy: input.userId, vanishSeconds, createdAt: new Date() };
  memory.rooms.push(room);
  memory.members.push({ id: memory.nextMemberId++, roomId: room.id, userId: input.userId, role: "host", joinedAt: new Date() });
  const dbId = await withDb(async (db) => {
    const inserted = await db.insert(msg2GroupRooms).values({ name, inviteCode, createdBy: input.userId, vanishSeconds });
    const id = readInsertId(inserted) || room.id;
    await db.insert(msg2GroupMembers).values({ roomId: id, userId: input.userId, role: "host" });
    return id;
  }, room.id);
  room.id = dbId || room.id;
  return { success: true as const, room, invitePath: `/messages?group=${encodeURIComponent(inviteCode)}` };
}

export async function joinGroupRoom(input: { userId: number; inviteCode?: string; roomId?: number; handle?: string }) {
  let room: RoomRow | null = null;
  if (input.inviteCode) {
    const code = input.inviteCode.trim();
    room = await withDb(async (db) => {
      const [row] = await db.select().from(msg2GroupRooms).where(eq(msg2GroupRooms.inviteCode, code)).limit(1);
      return row ?? null;
    }, null as RoomRow | null) ?? memory.rooms.find((item) => item.inviteCode === code) ?? null;
  } else if (input.roomId) {
    room = await getRoom(input.roomId);
  }
  if (!room) return { success: false as const, message: "Group invite was not found." };
  if (await memberOf(room.id, input.userId)) return { success: true as const, room, alreadyMember: true };
  memory.members.push({ id: memory.nextMemberId++, roomId: room.id, userId: input.userId, role: "member", joinedAt: new Date() });
  await withDb(async (db) => {
    await db.insert(msg2GroupMembers).values({ roomId: room!.id, userId: input.userId, role: "member" });
    return true;
  }, true);
  return { success: true as const, room, alreadyMember: false };
}

export async function inviteHandleToGroup(input: { userId: number; roomId: number; handle: string }) {
  const room = await getRoom(input.roomId);
  if (!room || !(await memberOf(room.id, input.userId))) return { success: false as const, message: "Join the group before inviting." };
  const peer = await lookupUserByHandle(input.handle);
  if (!peer) return { success: false as const, message: "No user matched that handle." };
  if (await messagingBlocked(input.userId, peer.id)) return { success: false as const, message: "Cannot invite this user due to a block." };
  const joined = await joinGroupRoom({ userId: peer.id, roomId: room.id });
  return { ...joined, invitedUserId: peer.id, invitePath: `/messages?group=${encodeURIComponent(room.inviteCode)}` };
}

export async function listGroupRooms(userId: number) {
  const dbRooms = await withDb(async (db) => {
    const memberships = await db.select().from(msg2GroupMembers).where(eq(msg2GroupMembers.userId, userId));
    const rooms = [];
    for (const membership of memberships) {
      const [room] = await db.select().from(msg2GroupRooms).where(eq(msg2GroupRooms.id, membership.roomId)).limit(1);
      if (room) rooms.push(room);
    }
    return rooms;
  }, [] as RoomRow[]);
  const rooms = dbRooms.length > 0
    ? dbRooms
    : memory.rooms.filter((room) => memory.members.some((member) => member.roomId === room.id && member.userId === userId));
  const listed = [];
  for (const room of rooms) {
    const messages = await listGroupMessages(userId, room.id);
    const last = messages[messages.length - 1];
    const membership = await memberOf(room.id, userId);
    const unreadCount = messages.filter((message) => message.senderId !== userId && !message.readAt).length;
    listed.push({
      ...room,
      lastMessage: last?.kind === "voice" ? "Voice note" : last?.kind === "image" ? "Photo" : last?.content ?? "Group created",
      memberCount: (await listGroupMembers(room.id)).length,
      unreadCount,
      muted: Boolean(membership?.muted),
      pinned: Boolean(membership?.pinned),
      archived: Boolean(membership?.archived),
    });
  }
  return listed;
}

export async function listGroupMembers(roomId: number) {
  const dbMembers = await withDb(async (db) => db.select().from(msg2GroupMembers).where(eq(msg2GroupMembers.roomId, roomId)), [] as MemberRow[]);
  const members = dbMembers.length > 0 ? dbMembers : memory.members.filter((row) => row.roomId === roomId);
  const named = [];
  for (const member of members) {
    named.push({ ...member, displayName: await displayName(member.userId) });
  }
  return named;
}

function burnExpired(messages: GroupMessageRow[]) {
  const now = Date.now();
  for (const message of messages) {
    if (message.burnedAt || !message.vanishSeconds || !message.readAt) continue;
    if (now - message.readAt.getTime() >= message.vanishSeconds * 1000) {
      message.burnedAt = new Date();
      message.content = "[vanished]";
      message.voicePayload = null;
    }
  }
}

export async function listGroupMessages(userId: number, roomId: number) {
  if (!(await memberOf(roomId, userId))) return [];
  const dbRows = await withDb(async (db) => db.select().from(msg2GroupMessages).where(eq(msg2GroupMessages.roomId, roomId)).orderBy(msg2GroupMessages.createdAt), [] as GroupMessageRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.messages.filter((row) => row.roomId === roomId);
  burnExpired(rows);
  const visible = rows.filter((row) => !row.burnedAt);
  const withReactions = [];
  for (const message of visible) {
    const reply = message.replyToId ? visible.find((item) => item.id === message.replyToId) : null;
    withReactions.push({
      ...message,
      content: message.deletedAt ? "Message deleted" : message.content,
      senderName: await displayName(message.senderId),
      reactions: await listReactions("group", message.id),
      replyPreview: reply ? { id: reply.id, senderId: reply.senderId, content: reply.deletedAt ? "Message deleted" : reply.content.slice(0, 140) } : null,
    });
  }
  return withReactions;
}

export async function sendGroupMessage(input: {
  userId: number;
  roomId: number;
  content?: string;
  kind?: "text" | "voice" | "game_invite" | "image";
  voicePayload?: string;
  durationMs?: number;
  replyToId?: number | null;
  attachmentUrl?: string | null;
  attachmentMime?: string | null;
  attachmentName?: string | null;
}) {
  const rate = checkMessagingRate(input.userId, "api:dm.send");
  if (!rate.allowed) return { success: false as const, message: "Message rate limit exceeded." };
  const room = await getRoom(input.roomId);
  if (!room || !(await memberOf(room.id, input.userId))) return { success: false as const, message: "Join the group to send messages." };
  const kind = input.kind ?? "text";
  const content = sanitizeMessageText(input.content ?? "");
  if (kind === "text" && !content) return { success: false as const, message: "Message cannot be empty." };
  if (kind === "text") {
    const spam = guardOutboundText(input.userId, `group:${room.id}`, content);
    if (!spam.ok) return { success: false as const, message: spam.message };
  }
  if (kind === "voice" && !(input.voicePayload && input.voicePayload.length > 8) && !input.attachmentUrl) {
    return { success: false as const, message: "Voice note payload is missing." };
  }
  if (kind === "image" && !input.attachmentUrl) return { success: false as const, message: "Image attachment is missing." };
  if ((input.voicePayload?.length ?? 0) > 400_000) return { success: false as const, message: "Voice note is too large." };
  const row: GroupMessageRow = {
    id: memory.nextMessageId++,
    roomId: room.id,
    senderId: input.userId,
    kind,
    content: kind === "voice" ? (content || "Voice note") : kind === "image" ? (content || (input.attachmentMime === "image/gif" ? "GIF" : "Photo")) : content.slice(0, 4000),
    voicePayload: input.voicePayload ?? null,
    durationMs: input.durationMs ?? null,
    vanishSeconds: room.vanishSeconds,
    readAt: null,
    burnedAt: null,
    replyToId: input.replyToId ?? null,
    attachmentUrl: input.attachmentUrl ?? null,
    attachmentMime: input.attachmentMime ?? null,
    attachmentName: input.attachmentName ?? null,
    editedAt: null,
    deletedAt: null,
    linkPreviewUrl: kind === "text" ? extractFirstHttpUrl(content) : null,
    linkPreviewTitle: kind === "text" ? extractFirstHttpUrl(content) : null,
    createdAt: new Date(),
  };
  memory.messages.push(row);
  const dbId = await withDb(async (db) => {
    const inserted = await db.insert(msg2GroupMessages).values({
      roomId: row.roomId,
      senderId: row.senderId,
      kind: row.kind,
      content: row.content,
      voicePayload: row.voicePayload,
      durationMs: row.durationMs,
      vanishSeconds: row.vanishSeconds,
      replyToId: row.replyToId,
      attachmentUrl: row.attachmentUrl,
      attachmentMime: row.attachmentMime,
      attachmentName: row.attachmentName,
      linkPreviewUrl: row.linkPreviewUrl,
      linkPreviewTitle: row.linkPreviewTitle,
    });
    return readInsertId(inserted) || row.id;
  }, row.id);
  row.id = dbId || row.id;
  const members = await listGroupMembers(room.id);
  broadcastMessagingEvent(members.map((member) => member.userId), { type: "group", roomId: room.id, messageId: row.id });
  try {
    const growth = await import("./growth-store");
    for (const member of members) {
      if (member.userId === input.userId || member.muted) continue;
      await growth.pushNotification({
        userId: member.userId,
        kind: "directMessage",
        title: room.name,
        body: "New group message",
        href: "/messages",
      });
    }
  } catch {
    // Group delivery stays available if the activity inbox is unavailable.
  }
  return { success: true as const, message: row };
}

export async function markGroupRead(userId: number, roomId: number) {
  if (!(await memberOf(roomId, userId))) return { success: false as const, message: "Not a member." };
  const now = new Date();
  for (const message of memory.messages) {
    if (message.roomId === roomId && message.senderId !== userId && !message.readAt) message.readAt = now;
  }
  await withDb(async (db) => {
    const rows = await db.select().from(msg2GroupMessages).where(eq(msg2GroupMessages.roomId, roomId));
    for (const row of rows) {
      if (row.senderId === userId || row.readAt) continue;
      await db.update(msg2GroupMessages).set({ readAt: now }).where(eq(msg2GroupMessages.id, row.id));
    }
    await db.update(msg2GroupMembers).set({ lastReadAt: now }).where(and(eq(msg2GroupMembers.roomId, roomId), eq(msg2GroupMembers.userId, userId)));
    return true;
  }, true);
  const membership = memory.members.find((row) => row.roomId === roomId && row.userId === userId);
  if (membership) membership.lastReadAt = now;
  return { success: true as const };
}

export async function setGroupVanish(userId: number, roomId: number, vanishSeconds: number) {
  const room = await getRoom(roomId);
  if (!room || !(await memberOf(roomId, userId))) return { success: false as const, message: "Not a member." };
  const next = Math.max(0, Math.min(300, Math.floor(vanishSeconds)));
  room.vanishSeconds = next;
  const mem = memory.rooms.find((item) => item.id === roomId);
  if (mem) mem.vanishSeconds = next;
  await withDb(async (db) => {
    await db.update(msg2GroupRooms).set({ vanishSeconds: next }).where(eq(msg2GroupRooms.id, roomId));
    return true;
  }, true);
  return { success: true as const, vanishSeconds: next };
}

export async function listReactions(scope: "dm" | "group", messageId: number) {
  const dbRows = await withDb(async (db) => {
    return db.select().from(msg2MessageReactions).where(and(eq(msg2MessageReactions.scope, scope), eq(msg2MessageReactions.messageId, messageId)));
  }, [] as ReactionRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.reactions.filter((row) => row.scope === scope && row.messageId === messageId);
  const counts: Record<string, number> = {};
  for (const emoji of SPRINT95_REACTIONS) counts[emoji] = 0;
  for (const emoji of MSG2_REACTIONS) counts[emoji] = counts[emoji] ?? 0;
  for (const row of rows) counts[row.emoji] = (counts[row.emoji] ?? 0) + 1;
  return { counts, mine: rows.filter((row) => row.userId).map((row) => ({ userId: row.userId, emoji: row.emoji })) };
}

export async function reactToMessage(input: { userId: number; scope: "dm" | "group"; messageId: number; emoji: string }) {
  if (!isSprint95Reaction(input.emoji)) return { success: false as const, message: "Unsupported reaction." };
  const existing = memory.reactions.find((row) => row.scope === input.scope && row.messageId === input.messageId && row.userId === input.userId && row.emoji === input.emoji);
  if (existing) {
    memory.reactions = memory.reactions.filter((row) => row !== existing);
    await withDb(async (db) => {
      await db.delete(msg2MessageReactions).where(and(
        eq(msg2MessageReactions.scope, input.scope),
        eq(msg2MessageReactions.messageId, input.messageId),
        eq(msg2MessageReactions.userId, input.userId),
        eq(msg2MessageReactions.emoji, input.emoji),
      ));
      return true;
    }, true);
    return { success: true as const, toggled: "off" as const, reactions: await listReactions(input.scope, input.messageId) };
  }
  const row: ReactionRow = { id: memory.nextReactionId++, scope: input.scope, messageId: input.messageId, userId: input.userId, emoji: input.emoji, createdAt: new Date() };
  memory.reactions.push(row);
  await withDb(async (db) => {
    await db.insert(msg2MessageReactions).values({ scope: row.scope, messageId: row.messageId, userId: row.userId, emoji: row.emoji });
    return true;
  }, true);
  return { success: true as const, toggled: "on" as const, reactions: await listReactions(input.scope, input.messageId) };
}

export async function setTyping(input: { userId: number; scope: "dm" | "group"; scopeId: number }) {
  const expiresAt = new Date(Date.now() + 4000);
  memory.typing = memory.typing.filter((row) => !(row.scope === input.scope && row.scopeId === input.scopeId && row.userId === input.userId));
  memory.typing.push({ scope: input.scope, scopeId: input.scopeId, userId: input.userId, expiresAt });
  await withDb(async (db) => {
    await db.insert(msg2Typing).values({ scope: input.scope, scopeId: input.scopeId, userId: input.userId, expiresAt }).onDuplicateKeyUpdate({ set: { expiresAt } });
    return true;
  }, true);
  return { success: true as const };
}

export async function listTyping(scope: "dm" | "group", scopeId: number, viewerId: number) {
  const now = new Date();
  const dbRows = await withDb(async (db) => {
    return db.select().from(msg2Typing).where(and(eq(msg2Typing.scope, scope), eq(msg2Typing.scopeId, scopeId), gt(msg2Typing.expiresAt, now)));
  }, [] as Array<{ userId: number; expiresAt: Date }>);
  const rows = (dbRows.length > 0 ? dbRows : memory.typing.filter((row) => row.scope === scope && row.scopeId === scopeId && row.expiresAt > now))
    .filter((row) => row.userId !== viewerId);
  const named = [];
  for (const row of rows) named.push({ userId: row.userId, displayName: await displayName(row.userId) });
  return named;
}

async function listPartyMemberIds(callId: string) {
  const { msg95PartyMembers } = await import("../drizzle/schema-extended");
  const dbRows = await withDb(async (db) => db.select().from(msg95PartyMembers).where(eq(msg95PartyMembers.callId, callId)), [] as Array<{ userId: number }>);
  const ids = dbRows.length > 0 ? dbRows.map((row) => row.userId) : memory.partyMembers.filter((row) => row.callId === callId).map((row) => row.userId);
  return [...new Set(ids)];
}

async function addPartyMember(callId: string, userId: number) {
  const members = await listPartyMemberIds(callId);
  if (members.includes(userId)) return { success: true as const, members };
  if (members.length >= SPRINT95_PARTY_MAX) return { success: false as const, message: "Group voice is limited to 4 people.", members };
  memory.partyMembers.push({ callId, userId });
  const { msg95PartyMembers } = await import("../drizzle/schema-extended");
  await withDb(async (db) => {
    await db.insert(msg95PartyMembers).values({ callId, userId });
    return true;
  }, true);
  return { success: true as const, members: [...members, userId] };
}

export async function startPartyCall(input: { userId: number; roomId: number; media: "audio" | "video" }) {
  if (!(await memberOf(input.roomId, input.userId))) return { success: false as const, message: "Join the group to start a party call." };
  const live = memory.calls.find((call) => call.roomId === input.roomId && call.status === "live")
    ?? await withDb(async (db) => {
      const [row] = await db.select().from(msg2PartyCalls).where(and(eq(msg2PartyCalls.roomId, input.roomId), eq(msg2PartyCalls.status, "live"))).limit(1);
      return row ?? null;
    }, null as PartyCallRow | null);
  if (live) {
    const joined = await addPartyMember(live.id, input.userId);
    if (!joined.success) return joined;
    return { success: true as const, call: live, reused: true, members: joined.members };
  }
  const call: PartyCallRow = { id: nanoid(16), roomId: input.roomId, hostId: input.userId, media: input.media, status: "live", startedAt: new Date(), endedAt: null };
  memory.calls.push(call);
  await withDb(async (db) => {
    await db.insert(msg2PartyCalls).values({ id: call.id, roomId: call.roomId, hostId: call.hostId, media: call.media, status: "live" });
    return true;
  }, true);
  const joined = await addPartyMember(call.id, input.userId);
  return { success: true as const, call, reused: false, members: joined.success ? joined.members : [input.userId] };
}

export async function listPartyMembers(userId: number, callId: string) {
  const call = memory.calls.find((item) => item.id === callId)
    ?? await withDb(async (db) => {
      const [row] = await db.select().from(msg2PartyCalls).where(eq(msg2PartyCalls.id, callId)).limit(1);
      return row ?? null;
    }, null as PartyCallRow | null);
  if (!call) return { success: false as const, message: "Call not found.", members: [] as number[] };
  if (!(await memberOf(call.roomId, userId))) return { success: false as const, message: "Not a participant.", members: [] as number[] };
  return { success: true as const, members: await listPartyMemberIds(callId), call };
}

export async function endPartyCall(userId: number, callId: string) {
  const call = memory.calls.find((item) => item.id === callId)
    ?? await withDb(async (db) => {
      const [row] = await db.select().from(msg2PartyCalls).where(eq(msg2PartyCalls.id, callId)).limit(1);
      return row ?? null;
    }, null as PartyCallRow | null);
  if (!call) return { success: false as const, message: "Call not found." };
  if (!(await memberOf(call.roomId, userId))) return { success: false as const, message: "Not a participant." };
  call.status = "ended";
  call.endedAt = new Date();
  await withDb(async (db) => {
    await db.update(msg2PartyCalls).set({ status: "ended", endedAt: new Date() }).where(eq(msg2PartyCalls.id, callId));
    return true;
  }, true);
  return { success: true as const };
}

export async function postPartySignal(input: { userId: number; callId: string; targetId: number; kind: string; payload: string }) {
  const call = memory.calls.find((item) => item.id === input.callId)
    ?? await withDb(async (db) => {
      const [row] = await db.select().from(msg2PartyCalls).where(eq(msg2PartyCalls.id, input.callId)).limit(1);
      return row ?? null;
    }, null as PartyCallRow | null);
  if (!call || call.status !== "live") return { success: false as const, message: "Party call is not live." };
  if (!(await memberOf(call.roomId, input.userId)) || !(await memberOf(call.roomId, input.targetId))) {
    return { success: false as const, message: "Signal target must be in the group." };
  }
  const row: PartySignalRow = { id: memory.nextSignalId++, callId: input.callId, senderId: input.userId, targetId: input.targetId, kind: input.kind, payload: input.payload.slice(0, 20_000), createdAt: new Date() };
  memory.signals.push(row);
  await withDb(async (db) => {
    await db.insert(msg2PartySignals).values({ callId: row.callId, senderId: row.senderId, targetId: row.targetId, kind: row.kind, payload: row.payload });
    return true;
  }, true);
  return { success: true as const };
}

export async function listPartySignals(userId: number, callId: string, afterId: number) {
  const call = memory.calls.find((item) => item.id === callId)
    ?? await withDb(async (db) => {
      const [row] = await db.select().from(msg2PartyCalls).where(eq(msg2PartyCalls.id, callId)).limit(1);
      return row ?? null;
    }, null as PartyCallRow | null);
  if (!call) return { success: false as const, message: "Call not found.", signals: [] as PartySignalRow[], call: null };
  if (!(await memberOf(call.roomId, userId))) return { success: false as const, message: "Not a participant.", signals: [] as PartySignalRow[], call: null };
  const dbSignals = await withDb(async (db) => db.select().from(msg2PartySignals).where(eq(msg2PartySignals.callId, callId)).orderBy(msg2PartySignals.id), [] as PartySignalRow[]);
  const signals = (dbSignals.length > 0 ? dbSignals : memory.signals.filter((signal) => signal.callId === callId))
    .filter((signal) => signal.id > afterId && signal.targetId === userId);
  return { success: true as const, signals, call };
}

export async function sendDirectVoiceNote(input: { senderId: number; threadId: number; voicePayload: string; durationMs: number; burnAfterReading?: boolean; attachmentUrl?: string | null }) {
  if (input.voicePayload.length > 400_000) return { success: false as const, message: "Voice note is too large." };
  return sendInboxMessage({
    senderId: input.senderId,
    threadId: input.threadId,
    content: `Voice note · ${Math.max(1, Math.round(input.durationMs / 1000))}s`,
    ciphertext: input.attachmentUrl ? null : input.voicePayload,
    encrypted: false,
    burnAfterReading: input.burnAfterReading,
    kind: "voice",
    attachmentUrl: input.attachmentUrl ?? (input.voicePayload.startsWith("data:") ? input.voicePayload : null),
    attachmentMime: "audio/webm",
    attachmentName: "voice-note.webm",
  });
}

export async function setGroupMuted(userId: number, roomId: number, muted: boolean) {
  const membership = await memberOf(roomId, userId);
  if (!membership) return { success: false as const, message: "Not a member." };
  membership.muted = muted;
  const mem = memory.members.find((row) => row.roomId === roomId && row.userId === userId);
  if (mem) mem.muted = muted;
  await withDb(async (db) => {
    await db.update(msg2GroupMembers).set({ muted }).where(and(eq(msg2GroupMembers.roomId, roomId), eq(msg2GroupMembers.userId, userId)));
    return true;
  }, true);
  return { success: true as const, muted };
}

export async function searchGroupMessages(userId: number, query: string) {
  const needle = sanitizeMessageText(query, 80).toLowerCase();
  if (needle.length < 2) return [];
  const rooms = await listGroupRooms(userId);
  const hits = [];
  for (const room of rooms) {
    const messages = await listGroupMessages(userId, room.id);
    for (const message of messages) {
      if (message.content.toLowerCase().includes(needle)) {
        hits.push({ roomId: room.id, messageId: message.id, roomName: room.name, preview: message.content.slice(0, 140), createdAt: message.createdAt });
      }
    }
  }
  return hits.slice(0, 40);
}

export async function setGroupPinned(userId: number, roomId: number, pinned: boolean) {
  if (!(await memberOf(roomId, userId))) return { success: false as const, message: "Join the group to pin it." };
  const member = memory.members.find((row) => row.roomId === roomId && row.userId === userId);
  if (member) member.pinned = pinned;
  await withDb(async (db) => {
    await db.update(msg2GroupMembers).set({ pinned }).where(and(eq(msg2GroupMembers.roomId, roomId), eq(msg2GroupMembers.userId, userId)));
    return true;
  }, true);
  return { success: true as const, pinned };
}

export async function setGroupArchived(userId: number, roomId: number, archived: boolean) {
  if (!(await memberOf(roomId, userId))) return { success: false as const, message: "Join the group to archive it." };
  const member = memory.members.find((row) => row.roomId === roomId && row.userId === userId);
  if (member) member.archived = archived;
  await withDb(async (db) => {
    await db.update(msg2GroupMembers).set({ archived }).where(and(eq(msg2GroupMembers.roomId, roomId), eq(msg2GroupMembers.userId, userId)));
    return true;
  }, true);
  return { success: true as const, archived };
}

export async function editGroupMessage(userId: number, messageId: number, content: string) {
  const rate = checkMessagingRate(userId, "api:dm.edit");
  if (!rate.allowed) return { success: false as const, message: "Edit rate limit exceeded." };
  const text = sanitizeMessageText(content);
  if (!text) return { success: false as const, message: "Message cannot be empty." };
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(msg2GroupMessages).where(eq(msg2GroupMessages.id, messageId)).limit(1);
    return row ?? null;
  }, null as GroupMessageRow | null);
  const row = dbRow ?? memory.messages.find((item) => item.id === messageId) ?? null;
  if (!row || row.senderId !== userId) return { success: false as const, message: "You can only edit your own messages." };
  if (row.deletedAt || row.kind !== "text") return { success: false as const, message: "This message cannot be edited." };
  if (!(await memberOf(row.roomId, userId))) return { success: false as const, message: "Join the group to edit messages." };
  row.content = text;
  row.editedAt = new Date();
  row.linkPreviewUrl = extractFirstHttpUrl(text);
  row.linkPreviewTitle = row.linkPreviewUrl;
  const mem = memory.messages.find((item) => item.id === messageId);
  if (mem) Object.assign(mem, row);
  await withDb(async (db) => {
    await db.update(msg2GroupMessages).set({
      content: text,
      editedAt: row.editedAt,
      linkPreviewUrl: row.linkPreviewUrl,
      linkPreviewTitle: row.linkPreviewTitle,
    }).where(eq(msg2GroupMessages.id, messageId));
    return true;
  }, true);
  return { success: true as const, message: row };
}

export async function deleteGroupMessage(userId: number, messageId: number) {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(msg2GroupMessages).where(eq(msg2GroupMessages.id, messageId)).limit(1);
    return row ?? null;
  }, null as GroupMessageRow | null);
  const row = dbRow ?? memory.messages.find((item) => item.id === messageId) ?? null;
  if (!row || row.senderId !== userId) return { success: false as const, message: "You can only delete your own messages." };
  row.deletedAt = new Date();
  row.content = "Message deleted";
  row.attachmentUrl = null;
  const mem = memory.messages.find((item) => item.id === messageId);
  if (mem) Object.assign(mem, row);
  await withDb(async (db) => {
    await db.update(msg2GroupMessages).set({ deletedAt: row.deletedAt, content: "Message deleted", attachmentUrl: null }).where(eq(msg2GroupMessages.id, messageId));
    return true;
  }, true);
  return { success: true as const };
}

export function resetMessaging2MemoryForTests() {
  memory.nextRoomId = 1;
  memory.nextMemberId = 1;
  memory.nextMessageId = 1;
  memory.nextReactionId = 1;
  memory.nextSignalId = 1;
  memory.rooms = [];
  memory.members = [];
  memory.messages = [];
  memory.reactions = [];
  memory.typing = [];
  memory.calls = [];
  memory.signals = [];
  memory.partyMembers = [];
}
