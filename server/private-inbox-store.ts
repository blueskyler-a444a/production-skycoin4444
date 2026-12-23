import { and, desc, eq, or } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getDb, areUsersBlocked } from "./db";
import { pgpIdentities, users } from "../drizzle/schema";
import { privateInboxMessages, privateInboxThreads, webrtcCallSessions, webrtcCallSignals } from "../drizzle/schema-extended";

type ThreadRow = {
  id: number;
  userLowId: number;
  userHighId: number;
  lastMessageAt: Date | null;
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

export async function getPgpPublicKey(userId: number) {
  return withDb(async (db) => {
    const [row] = await db.select().from(pgpIdentities).where(eq(pgpIdentities.userId, userId)).limit(1);
    if (!row || row.revokedAt) return null;
    return { userId, fingerprint: row.fingerprint, publicKey: row.publicKey };
  }, null);
}

export async function ensureThread(userId: number, peerId: number) {
  if (userId === peerId) return { success: false as const, message: "You cannot message yourself." };
  if (await areUsersBlocked(userId, peerId)) return { success: false as const, message: "Cannot message this user due to a block." };
  const { low, high } = pairIds(userId, peerId);
  const existingMem = memory.threads.find((thread) => thread.userLowId === low && thread.userHighId === high);
  const dbThread = await withDb(async (db) => {
    const [existing] = await db.select().from(privateInboxThreads).where(and(eq(privateInboxThreads.userLowId, low), eq(privateInboxThreads.userHighId, high))).limit(1);
    if (existing) return existing;
    const inserted = await db.insert(privateInboxThreads).values({ userLowId: low, userHighId: high });
    const id = readInsertId(inserted);
    if (id) return { id, userLowId: low, userHighId: high, lastMessageAt: null, createdAt: new Date() };
    const [created] = await db.select().from(privateInboxThreads).where(and(eq(privateInboxThreads.userLowId, low), eq(privateInboxThreads.userHighId, high))).limit(1);
    return created ?? { id: 0, userLowId: low, userHighId: high, lastMessageAt: null, createdAt: new Date() };
  }, null as ThreadRow | null);
  if (dbThread) return { success: true as const, thread: dbThread };
  if (existingMem) return { success: true as const, thread: existingMem };
  const thread: ThreadRow = { id: memory.nextThreadId++, userLowId: low, userHighId: high, lastMessageAt: null, createdAt: new Date() };
  memory.threads.push(thread);
  return { success: true as const, thread };
}

export async function listInbox(userId: number) {
  const dbThreads = await withDb(async (db) => {
    return db.select().from(privateInboxThreads).where(or(eq(privateInboxThreads.userLowId, userId), eq(privateInboxThreads.userHighId, userId))).orderBy(desc(privateInboxThreads.lastMessageAt));
  }, [] as ThreadRow[]);
  const threads = dbThreads.length > 0 ? dbThreads : memory.threads.filter((thread) => thread.userLowId === userId || thread.userHighId === userId);
  const conversations = [];
  for (const thread of threads) {
    const peerId = thread.userLowId === userId ? thread.userHighId : thread.userLowId;
    const messages = await listMessages(userId, thread.id);
    const unread = messages.filter((message) => message.recipientId === userId && !message.readAt && !message.burnedAt).length;
    const last = messages[messages.length - 1];
    conversations.push({
      id: thread.id,
      peerId,
      participantName: await displayName(peerId),
      lastMessage: last?.burnedAt ? "Burned after reading" : last?.encrypted ? "PGP encrypted message" : last?.content ?? "Start a conversation",
      lastMessageAt: last?.createdAt ?? thread.lastMessageAt,
      unreadCount: unread,
      pinned: messages.some((message) => message.pinned),
    });
  }
  conversations.sort((a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.lastMessageAt ?? 0).getTime() - new Date(a.lastMessageAt ?? 0).getTime());
  return conversations;
}

export async function listMessages(userId: number, threadId: number) {
  const thread = await getThreadForUser(userId, threadId);
  if (!thread) return [];
  const dbRows = await withDb(async (db) => {
    return db.select().from(privateInboxMessages).where(eq(privateInboxMessages.threadId, threadId)).orderBy(privateInboxMessages.createdAt);
  }, [] as MessageRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.messages.filter((message) => message.threadId === threadId);
  return rows.filter((message) => !message.burnedAt);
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
}) {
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
  if (await areUsersBlocked(input.senderId, recipientId)) {
    return { success: false as const, message: "Cannot message this user due to a block." };
  }
  const content = input.content.trim();
  if (!content && !input.ciphertext) return { success: false as const, message: "Message cannot be empty." };
  const row: MessageRow = {
    id: memory.nextMessageId++,
    threadId,
    senderId: input.senderId,
    recipientId,
    content: input.encrypted ? "[PGP encrypted]" : content.slice(0, 4000),
    ciphertext: input.ciphertext ?? null,
    encrypted: Boolean(input.encrypted),
    burnAfterReading: Boolean(input.burnAfterReading),
    readAt: null,
    burnedAt: null,
    pinned: Boolean(input.pinned),
    kind: input.kind ?? "text",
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
  return { success: true as const, message: row, threadId };
}

export async function markInboxRead(userId: number, threadId: number) {
  const messages = await listMessages(userId, threadId);
  const now = new Date();
  for (const message of messages) {
    if (message.recipientId !== userId || message.readAt) continue;
    message.readAt = now;
    if (message.burnAfterReading) message.burnedAt = now;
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
  return { success: true as const };
}

export async function unreadInboxCount(userId: number) {
  const conversations = await listInbox(userId);
  return { count: conversations.reduce((sum, item) => sum + item.unreadCount, 0) };
}

export async function startCall(input: { callerId: number; calleeId: number; media: "audio" | "video" }) {
  if (input.callerId === input.calleeId) return { success: false as const, message: "You cannot call yourself." };
  if (await areUsersBlocked(input.callerId, input.calleeId)) return { success: false as const, message: "Cannot call this user due to a block." };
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

export async function updateCallStatus(userId: number, callId: string, status: "answered" | "declined" | "ended" | "offline") {
  const dbCall = await withDb(async (db) => {
    const [call] = await db.select().from(webrtcCallSessions).where(eq(webrtcCallSessions.id, callId)).limit(1);
    return call ?? null;
  }, null as CallRow | null);
  const call = dbCall ?? memory.calls.find((item) => item.id === callId) ?? null;
  if (!call) return { success: false as const, message: "Call not found." };
  if (call.callerId !== userId && call.calleeId !== userId) return { success: false as const, message: "Not a participant." };
  call.status = status;
  call.updatedAt = new Date();
  await withDb(async (db) => {
    await db.update(webrtcCallSessions).set({ status }).where(eq(webrtcCallSessions.id, callId));
    return true;
  }, true);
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
