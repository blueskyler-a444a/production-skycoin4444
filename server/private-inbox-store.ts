import { and, desc, eq, or } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getDb } from "./db";
import { pgpIdentities, users } from "../drizzle/schema";
import { privateInboxMessages, privateInboxThreads, webrtcCallSessions, webrtcCallSignals } from "../drizzle/schema-extended";
import { missedCallCopy, sanitizeMessageText } from "@shared/sprint95";
import {
  checkMessagingRate,
  guardOutboundText,
  isThreadMuted,
  messagingBlocked,
  requireAgeGate,
  usersAreConnected,
} from "./sprint95-safety";
import { broadcastMessagingEvent } from "./sprint95-realtime";

type ThreadRow = {
  id: number;
  userLowId: number;
  userHighId: number;
  lastMessageAt: Date | null;
  requestStatus?: string;
  initiatorId?: number | null;
  context?: string;
  createdAt: Date;
};

type MessageRow = {
  id: number;
  threadId: number;
  senderId: number;
  recipientId: number;
  content: string;
  ciphertext: string | null;
  encrypted: boolean;
  burnAfterReading: boolean;
  readAt: Date | null;
  burnedAt: Date | null;
  pinned: boolean;
  kind: string;
  replyToId?: number | null;
  attachmentUrl?: string | null;
  attachmentMime?: string | null;
  attachmentName?: string | null;
  createdAt: Date;
};

type CallRow = {
  id: string;
  callerId: number;
  calleeId: number;
  media: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
};

type SignalRow = {
  id: number;
  callId: string;
  senderId: number;
  kind: string;
  payload: string;
  createdAt: Date;
};

const memory = {
  nextThreadId: 1,
  nextMessageId: 1,
  nextSignalId: 1,
  threads: [] as ThreadRow[],
  messages: [] as MessageRow[],
  calls: [] as CallRow[],
  signals: [] as SignalRow[],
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

function pairIds(a: number, b: number) {
  return a < b ? { low: a, high: b } : { low: b, high: a };
}

async function displayName(userId: number) {
  return withDb(async (db) => {
    const [row] = await db.select({ username: users.username, name: users.name, displayName: users.displayName }).from(users).where(eq(users.id, userId)).limit(1);
    return row?.displayName || row?.username || row?.name || `user-${userId}`;
  }, `user-${userId}`);
}

function threadStatus(thread: ThreadRow) {
  return thread.requestStatus || "accepted";
}

async function notifyInbox(userId: number, kind: "directMessage" | "missedCall" | "conversationRequest", title: string, body: string) {
  try {
    const growth = await import("./growth-store");
    await growth.pushNotification({ userId, kind, title, body, href: "/messages" });
  } catch {
    // Activity inbox stays optional if growth tables are unavailable.
  }
}

async function decorateMessages(rows: MessageRow[]) {
  const { listReactions } = await import("./sprint81-messaging-store");
  const decorated = [];
  for (const message of rows) {
    const reply = message.replyToId ? rows.find((item) => item.id === message.replyToId) : null;
    decorated.push({
      ...message,
      reactions: await listReactions("dm", message.id),
      replyPreview: reply
        ? {
            id: reply.id,
            senderId: reply.senderId,
            content: reply.encrypted ? "PGP encrypted message" : reply.kind === "voice" ? "Voice note" : reply.content.slice(0, 140),
          }
        : null,
    });
  }
  return decorated;
}

export async function getPgpPublicKey(userId: number) {
  return withDb(async (db) => {
    const [row] = await db.select().from(pgpIdentities).where(eq(pgpIdentities.userId, userId)).limit(1);
    if (!row || row.revokedAt) return null;
    return { userId, fingerprint: row.fingerprint, publicKey: row.publicKey };
  }, null);
}

export async function ensureThread(userId: number, peerId: number, options?: { requestIfStranger?: boolean; context?: string }) {
  if (userId === peerId) return { success: false as const, message: "You cannot message yourself." };
  if (await messagingBlocked(userId, peerId)) return { success: false as const, message: "Cannot message this user due to a block." };
  const context = options?.context === "dating" || options?.context === "lounge" ? options.context : "dm";
  const age = await requireAgeGate(userId, context);
  if (!age.ok) return { success: false as const, message: age.message };
  const connected = options?.requestIfStranger ? await usersAreConnected(userId, peerId) : true;
  const requestStatus = options?.requestIfStranger && !connected ? "pending" : "accepted";
  const { low, high } = pairIds(userId, peerId);
  const existingMem = memory.threads.find((thread) => thread.userLowId === low && thread.userHighId === high);
  const dbThread = await withDb(async (db) => {
    const [existing] = await db.select().from(privateInboxThreads).where(and(eq(privateInboxThreads.userLowId, low), eq(privateInboxThreads.userHighId, high))).limit(1);
    if (existing) return existing;
    const inserted = await db.insert(privateInboxThreads).values({
      userLowId: low,
      userHighId: high,
      requestStatus,
      initiatorId: userId,
      context,
    });
    const id = readInsertId(inserted);
    if (id) return { id, userLowId: low, userHighId: high, lastMessageAt: null, requestStatus, initiatorId: userId, context, createdAt: new Date() };
    const [created] = await db.select().from(privateInboxThreads).where(and(eq(privateInboxThreads.userLowId, low), eq(privateInboxThreads.userHighId, high))).limit(1);
    return created ?? { id: 0, userLowId: low, userHighId: high, lastMessageAt: null, requestStatus, initiatorId: userId, context, createdAt: new Date() };
  }, null as ThreadRow | null);
  if (dbThread) return { success: true as const, thread: dbThread, requested: threadStatus(dbThread) === "pending" };
  if (existingMem) return { success: true as const, thread: existingMem, requested: threadStatus(existingMem) === "pending" };
  const thread: ThreadRow = {
    id: memory.nextThreadId++,
    userLowId: low,
    userHighId: high,
    lastMessageAt: null,
    requestStatus,
    initiatorId: userId,
    context,
    createdAt: new Date(),
  };
  memory.threads.push(thread);
  if (requestStatus === "pending") {
    await notifyInbox(peerId, "conversationRequest", "New message request", "Someone you do not follow sent a conversation request.");
    broadcastMessagingEvent([peerId], { type: "request", threadId: thread.id });
  }
  return { success: true as const, thread, requested: requestStatus === "pending" };
}

export async function listInbox(userId: number) {
  const dbThreads = await withDb(async (db) => {
    return db.select().from(privateInboxThreads).where(or(eq(privateInboxThreads.userLowId, userId), eq(privateInboxThreads.userHighId, userId))).orderBy(desc(privateInboxThreads.lastMessageAt));
  }, [] as ThreadRow[]);
  const threads = dbThreads.length > 0 ? dbThreads : memory.threads.filter((thread) => thread.userLowId === userId || thread.userHighId === userId);
  const conversations = [];
  for (const thread of threads) {
    const peerId = thread.userLowId === userId ? thread.userHighId : thread.userLowId;
    if (await messagingBlocked(userId, peerId)) continue;
    const status = threadStatus(thread);
    if (status === "declined") continue;
    if (status === "pending" && thread.initiatorId && thread.initiatorId !== userId) {
      // Recipients see stranger requests in the requests list, not the main inbox.
    }
    const messages = await listRawMessages(userId, thread.id);
    const unread = messages.filter((message) => message.recipientId === userId && !message.readAt && !message.burnedAt).length;
    const last = messages[messages.length - 1];
    conversations.push({
      id: thread.id,
      peerId,
      participantName: await displayName(peerId),
      lastMessage: last?.burnedAt ? "Burned after reading" : last?.encrypted ? "PGP encrypted message" : last?.kind === "missed_call" ? last.content : last?.kind === "image" ? "Photo" : last?.kind === "voice" ? "Voice note" : last?.content ?? "Start a conversation",
      lastMessageAt: last?.createdAt ?? thread.lastMessageAt,
      unreadCount: unread,
      pinned: messages.some((message) => message.pinned),
      requestStatus: status,
      initiatorId: thread.initiatorId ?? null,
      context: thread.context ?? "dm",
      muted: await isThreadMuted(userId, thread.id),
      incomingRequest: status === "pending" && thread.initiatorId !== userId,
    });
  }
  conversations.sort((a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.lastMessageAt ?? 0).getTime() - new Date(a.lastMessageAt ?? 0).getTime());
  return conversations;
}

async function listRawMessages(userId: number, threadId: number) {
  const thread = await getThreadForUser(userId, threadId);
  if (!thread) return [] as MessageRow[];
  const dbRows = await withDb(async (db) => {
    return db.select().from(privateInboxMessages).where(eq(privateInboxMessages.threadId, threadId)).orderBy(privateInboxMessages.createdAt);
  }, [] as MessageRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.messages.filter((message) => message.threadId === threadId);
  return rows.filter((message) => !message.burnedAt);
}

export async function listMessages(userId: number, threadId: number) {
  return decorateMessages(await listRawMessages(userId, threadId));
}

async function getThreadForUser(userId: number, threadId: number) {
  const dbThread = await withDb(async (db) => {
    const [thread] = await db.select().from(privateInboxThreads).where(eq(privateInboxThreads.id, threadId)).limit(1);
    return thread ?? null;
  }, null as ThreadRow | null);
  const thread = dbThread ?? memory.threads.find((item) => item.id === threadId) ?? null;
  if (!thread) return null;
  if (thread.userLowId !== userId && thread.userHighId !== userId) return null;
  return thread;
}

export async function sendInboxMessage(input: {
  senderId: number;
  threadId?: number;
  recipientId?: number;
  content: string;
  ciphertext?: string | null;
  encrypted?: boolean;
  burnAfterReading?: boolean;
  pinned?: boolean;
  kind?: string;
  replyToId?: number | null;
  attachmentUrl?: string | null;
  attachmentMime?: string | null;
  attachmentName?: string | null;
  skipRateLimit?: boolean;
}) {
  if (!input.skipRateLimit) {
    const rate = checkMessagingRate(input.senderId, "api:dm.send");
    if (!rate.allowed) return { success: false as const, message: "Message rate limit exceeded." };
  }
  let threadId = input.threadId ?? 0;
  let recipientId = input.recipientId ?? 0;
  if (!threadId && recipientId) {
    const ensured = await ensureThread(input.senderId, recipientId);
    if (!ensured.success) return ensured;
    threadId = ensured.thread.id;
  }
  const thread = await getThreadForUser(input.senderId, threadId);
  if (!thread) return { success: false as const, message: "Conversation not found." };
  recipientId = thread.userLowId === input.senderId ? thread.userHighId : thread.userLowId;
  if (await messagingBlocked(input.senderId, recipientId)) {
    return { success: false as const, message: "Cannot message this user due to a block." };
  }
  const age = await requireAgeGate(input.senderId, thread.context ?? "dm");
  if (!age.ok) return { success: false as const, message: age.message };
  const status = threadStatus(thread);
  if (status === "declined") return { success: false as const, message: "This conversation request was declined." };
  if (status === "pending" && thread.initiatorId && thread.initiatorId !== input.senderId) {
    thread.requestStatus = "accepted";
    await withDb(async (db) => {
      await db.update(privateInboxThreads).set({ requestStatus: "accepted" }).where(eq(privateInboxThreads.id, threadId));
      return true;
    }, true);
  } else if (status === "pending" && thread.initiatorId === input.senderId) {
    const pendingRows = await listRawMessages(input.senderId, threadId);
    const pendingCount = pendingRows.filter((message) => message.senderId === input.senderId).length;
    if (pendingCount >= 3) return { success: false as const, message: "Wait for them to accept the request before sending more." };
  }
  const content = sanitizeMessageText(input.content);
  if (!content && !input.ciphertext && !input.attachmentUrl) return { success: false as const, message: "Message cannot be empty." };
  if (!input.encrypted && content && (input.kind ?? "text") === "text") {
    const spam = guardOutboundText(input.senderId, `dm:${threadId}`, content);
    if (!spam.ok) return { success: false as const, message: spam.message };
  }
  const row: MessageRow = {
    id: memory.nextMessageId++,
    threadId,
    senderId: input.senderId,
    recipientId,
    content: input.encrypted ? "[PGP encrypted]" : content.slice(0, 4000) || (input.kind === "image" ? "Photo" : input.kind === "voice" ? "Voice note" : content),
    ciphertext: input.ciphertext ?? null,
    encrypted: Boolean(input.encrypted),
    burnAfterReading: Boolean(input.burnAfterReading),
    readAt: null,
    burnedAt: null,
    pinned: Boolean(input.pinned),
    kind: input.kind ?? "text",
    replyToId: input.replyToId ?? null,
    attachmentUrl: input.attachmentUrl ?? null,
    attachmentMime: input.attachmentMime ?? null,
    attachmentName: input.attachmentName ?? null,
    createdAt: new Date(),
  };
  memory.messages.push(row);
  const dbId = await withDb(async (db) => {
    const inserted = await db.insert(privateInboxMessages).values({
      threadId,
      senderId: row.senderId,
      recipientId: row.recipientId,
      content: row.content,
      ciphertext: row.ciphertext,
      encrypted: row.encrypted,
      burnAfterReading: row.burnAfterReading,
      pinned: row.pinned,
      kind: row.kind,
      replyToId: row.replyToId,
      attachmentUrl: row.attachmentUrl,
      attachmentMime: row.attachmentMime,
      attachmentName: row.attachmentName,
    });
    await db.update(privateInboxThreads).set({ lastMessageAt: new Date() }).where(eq(privateInboxThreads.id, threadId));
    return Number((inserted as { insertId?: number }).insertId ?? row.id);
  }, row.id);
  row.id = dbId || row.id;
  const memThread = memory.threads.find((item) => item.id === threadId);
  if (memThread) memThread.lastMessageAt = new Date();
  try {
    const push = await import("./web-push-store");
    await push.sendPushToUser({
      userId: row.recipientId,
      title: row.kind === "match" ? "New dating match" : "New private message",
      body: row.encrypted ? "You received an encrypted message." : "Open Messages to read the latest note.",
      url: row.kind === "match" ? "/dating" : "/messages",
      pref: row.kind === "match" ? "dating" : "dms",
    });
  } catch {
    // Inbox delivery stays available if push is unconfigured.
  }
  const muted = await isThreadMuted(row.recipientId, threadId);
  if (!muted && row.kind !== "missed_call") {
    await notifyInbox(
      row.recipientId,
      threadStatus(thread) === "pending" ? "conversationRequest" : "directMessage",
      threadStatus(thread) === "pending" ? "New message request" : "New private message",
      row.encrypted ? "You received an encrypted message." : "Open Messages to read the latest note.",
    );
  }
  broadcastMessagingEvent([row.senderId, row.recipientId], { type: "message", threadId, messageId: row.id });
  return { success: true as const, message: row, threadId };
}

export async function markInboxRead(userId: number, threadId: number) {
  const messages = await listRawMessages(userId, threadId);
  const now = new Date();
  for (const message of messages) {
    if (message.recipientId !== userId || message.readAt) continue;
    message.readAt = now;
    if (message.burnAfterReading) message.burnedAt = now;
    const mem = memory.messages.find((item) => item.id === message.id);
    if (mem) {
      mem.readAt = now;
      if (mem.burnAfterReading) mem.burnedAt = now;
    }
  }
  await withDb(async (db) => {
    const rows = await db.select().from(privateInboxMessages).where(and(eq(privateInboxMessages.threadId, threadId), eq(privateInboxMessages.recipientId, userId)));
    for (const row of rows) {
      if (row.readAt) continue;
      await db.update(privateInboxMessages).set({
        readAt: now,
        burnedAt: row.burnAfterReading ? now : row.burnedAt,
        content: row.burnAfterReading ? "[burned]" : row.content,
        ciphertext: row.burnAfterReading ? null : row.ciphertext,
      }).where(eq(privateInboxMessages.id, row.id));
    }
    return true;
  }, true);
  const thread = await getThreadForUser(userId, threadId);
  if (thread) {
    const peerId = thread.userLowId === userId ? thread.userHighId : thread.userLowId;
    broadcastMessagingEvent([userId, peerId], { type: "read", threadId, readerId: userId });
  }
  return { success: true as const };
}

export async function unreadInboxCount(userId: number) {
  const conversations = await listInbox(userId);
  return { count: conversations.reduce((sum, item) => sum + item.unreadCount, 0) };
}

export async function startCall(input: { callerId: number; calleeId: number; media: "audio" | "video" }) {
  if (input.callerId === input.calleeId) return { success: false as const, message: "You cannot call yourself." };
  if (await messagingBlocked(input.callerId, input.calleeId)) return { success: false as const, message: "Cannot call this user due to a block." };
  const rate = checkMessagingRate(input.callerId, "api:dm.call");
  if (!rate.allowed) return { success: false as const, message: "Call rate limit exceeded." };
  const call: CallRow = {
    id: nanoid(16),
    callerId: input.callerId,
    calleeId: input.calleeId,
    media: input.media,
    status: "ringing",
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  memory.calls.unshift(call);
  await withDb(async (db) => {
    await db.insert(webrtcCallSessions).values(call);
    return true;
  }, true);
  try {
    const push = await import("./web-push-store");
    await push.sendPushToUser({
      userId: input.calleeId,
      title: input.media === "video" ? "Incoming video call" : "Incoming voice call",
      body: "Open Messages to answer or decline.",
      url: "/messages",
      pref: "calls",
    });
  } catch {
    // Calling stays available if push is unconfigured.
  }
  broadcastMessagingEvent([input.callerId, input.calleeId], { type: "call", callId: call.id, status: "ringing", media: call.media });
  return { success: true as const, call };
}

export async function listIncomingCalls(userId: number) {
  const dbRows = await withDb(async (db) => {
    return db.select().from(webrtcCallSessions).where(and(eq(webrtcCallSessions.calleeId, userId), eq(webrtcCallSessions.status, "ringing")));
  }, [] as CallRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.calls.filter((call) => call.calleeId === userId && call.status === "ringing");
  const withNames = [];
  for (const call of rows) {
    withNames.push({ ...call, callerName: await displayName(call.callerId) });
  }
  return withNames;
}

export async function updateCallStatus(userId: number, callId: string, status: "answered" | "declined" | "ended" | "offline" | "missed") {
  const dbCall = await withDb(async (db) => {
    const [call] = await db.select().from(webrtcCallSessions).where(eq(webrtcCallSessions.id, callId)).limit(1);
    return call ?? null;
  }, null as CallRow | null);
  const call = dbCall ?? memory.calls.find((item) => item.id === callId) ?? null;
  if (!call) return { success: false as const, message: "Call not found." };
  if (call.callerId !== userId && call.calleeId !== userId) return { success: false as const, message: "Not a participant." };
  const previous = call.status;
  call.status = status;
  call.updatedAt = new Date();
  await withDb(async (db) => {
    await db.update(webrtcCallSessions).set({ status }).where(eq(webrtcCallSessions.id, callId));
    return true;
  }, true);
  const missed = status === "missed" || status === "declined" || ((status === "ended" || status === "offline") && previous === "ringing");
  if (missed) {
    const thread = await ensureThread(call.callerId, call.calleeId);
    if (thread.success) {
      await sendInboxMessage({
        senderId: call.callerId,
        threadId: thread.thread.id,
        content: missedCallCopy(call.media),
        kind: "missed_call",
        skipRateLimit: true,
      });
      await notifyInbox(call.calleeId, "missedCall", missedCallCopy(call.media), "Open Messages to call back.");
    }
  }
  broadcastMessagingEvent([call.callerId, call.calleeId], { type: "call", callId: call.id, status });
  return { success: true as const, call };
}

export async function postCallSignal(input: { userId: number; callId: string; kind: string; payload: string }) {
  const dbCall = await withDb(async (db) => {
    const [call] = await db.select().from(webrtcCallSessions).where(eq(webrtcCallSessions.id, input.callId)).limit(1);
    return call ?? null;
  }, null as CallRow | null);
  const call = dbCall ?? memory.calls.find((item) => item.id === input.callId) ?? null;
  if (!call) return { success: false as const, message: "Call not found." };
  if (call.callerId !== input.userId && call.calleeId !== input.userId) return { success: false as const, message: "Not a participant." };
  const signal: SignalRow = {
    id: memory.nextSignalId++,
    callId: input.callId,
    senderId: input.userId,
    kind: input.kind,
    payload: input.payload.slice(0, 20_000),
    createdAt: new Date(),
  };
  memory.signals.push(signal);
  await withDb(async (db) => {
    await db.insert(webrtcCallSignals).values({
      callId: signal.callId,
      senderId: signal.senderId,
      kind: signal.kind,
      payload: signal.payload,
    });
    return true;
  }, true);
  return { success: true as const, signal };
}

export async function listCallSignals(userId: number, callId: string, afterId = 0) {
  const dbCall = await withDb(async (db) => {
    const [call] = await db.select().from(webrtcCallSessions).where(eq(webrtcCallSessions.id, callId)).limit(1);
    return call ?? null;
  }, null as CallRow | null);
  const call = dbCall ?? memory.calls.find((item) => item.id === callId) ?? null;
  if (!call) return { success: false as const, message: "Call not found.", signals: [] as SignalRow[], call: null };
  if (call.callerId !== userId && call.calleeId !== userId) return { success: false as const, message: "Not a participant.", signals: [] as SignalRow[], call: null };
  const dbSignals = await withDb(async (db) => {
    return db.select().from(webrtcCallSignals).where(eq(webrtcCallSignals.callId, callId)).orderBy(webrtcCallSignals.id);
  }, [] as SignalRow[]);
  const signals = (dbSignals.length > 0 ? dbSignals : memory.signals.filter((signal) => signal.callId === callId)).filter((signal) => signal.id > afterId && signal.senderId !== userId);
  return { success: true as const, signals, call };
}

export async function listConversationRequests(userId: number) {
  const conversations = await listInbox(userId);
  return conversations.filter((item) => item.incomingRequest);
}

export async function respondToConversationRequest(userId: number, threadId: number, accept: boolean) {
  const thread = await getThreadForUser(userId, threadId);
  if (!thread) return { success: false as const, message: "Conversation not found." };
  if (thread.initiatorId === userId) return { success: false as const, message: "Wait for the other person to respond." };
  thread.requestStatus = accept ? "accepted" : "declined";
  const mem = memory.threads.find((item) => item.id === threadId);
  if (mem) mem.requestStatus = thread.requestStatus;
  await withDb(async (db) => {
    await db.update(privateInboxThreads).set({ requestStatus: thread.requestStatus }).where(eq(privateInboxThreads.id, threadId));
    return true;
  }, true);
  const peerId = thread.userLowId === userId ? thread.userHighId : thread.userLowId;
  broadcastMessagingEvent([userId, peerId], { type: "request", threadId, status: thread.requestStatus });
  return { success: true as const, requestStatus: thread.requestStatus };
}

export async function searchInboxMessages(userId: number, query: string) {
  const rate = checkMessagingRate(userId, "api:dm.search");
  if (!rate.allowed) return [];
  const needle = sanitizeMessageText(query, 80).toLowerCase();
  if (needle.length < 2) return [];
  const conversations = await listInbox(userId);
  const hits = [];
  for (const convo of conversations) {
    if (convo.incomingRequest) continue;
    const messages = await listRawMessages(userId, convo.id);
    for (const message of messages) {
      if (message.encrypted) continue;
      if (message.content.toLowerCase().includes(needle)) {
        hits.push({
          threadId: convo.id,
          messageId: message.id,
          peerName: convo.participantName,
          preview: message.content.slice(0, 140),
          createdAt: message.createdAt,
        });
      }
    }
  }
  return hits.slice(0, 40);
}

export function resetPrivateInboxMemoryForTests() {
  memory.nextThreadId = 1;
  memory.nextMessageId = 1;
  memory.nextSignalId = 1;
  memory.threads = [];
  memory.messages = [];
  memory.calls = [];
  memory.signals = [];
}
