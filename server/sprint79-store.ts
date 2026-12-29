import { getDb } from "./db";
import {
  creatorVipClubs,
  creatorVipMemberships,
  creatorVipUpdates,
  hangoutChatMessages,
  hangoutMembers,
  hangoutReactions,
  hangoutRoomTips,
  hangoutRooms,
  hangoutSignals,
  jukeboxQueueItems,
  jukeboxTips,
  jukeboxVotes,
  skyReelComments,
  skyReelTips,
  skyReels,
} from "../drizzle/schema-extended";
import {
  DEMO_HANGOUT_ROOMS,
  DEMO_SKY_REELS,
  HANGOUT_DISCLAIMER,
  HANGOUT_SPEAKER_SEATS,
  JUKEBOX_BUMP_TIP,
  JUKEBOX_QUEUE_TIP,
  hangoutRequiresAgeGate,
  hangoutUsesCharityJukeboxSplit,
  isHangoutCategory,
  isHangoutReaction,
  jukeboxScore,
  orderJukeboxQueue,
  sanitizeHangoutText,
  sanitizeJukeboxTitle,
  sanitizeJukeboxUrl,
  splitHangoutTip,
  splitJukeboxTip,
  splitVipPass,
  type HangoutCategory,
  type HangoutRole,
} from "@shared/hangouts";
import { creditSky444t, debitSky444t } from "./ecosystem-pillars-store";
import { ensureSocialSandboxCredits } from "./universal-tips-store";

type RoomRow = {
  id: number;
  slug: string;
  title: string;
  topic: string;
  category: HangoutCategory;
  hostUserId: number;
  hostName: string;
  ageGated: boolean;
  jukeboxSplit: "creator" | "charity";
  listenerCount: number;
  speakerCount: number;
  tipTotal: number;
  status: "live" | "ended";
  createdAt: Date;
};

type MemberRow = {
  id: number;
  roomId: number;
  userId: number;
  displayName: string;
  role: HangoutRole;
  ageConfirmed: boolean;
  joinedAt: Date;
};

type ChatRow = { id: number; roomId: number; userId: number; displayName: string; body: string; createdAt: Date };
type ReactionRow = { id: number; roomId: number; userId: number; emoji: string; createdAt: Date };
type SignalRow = { id: number; roomId: number; senderId: number; targetId: number | null; kind: string; payload: string; createdAt: Date };
type TipRow = {
  id: number;
  roomId: number;
  senderId: number;
  recipientId: number;
  amount: number;
  recipientAmount: number;
  platformAmount: number;
  charityAmount: number;
  clientRequestId: string;
  createdAt: Date;
};
type ReelRow = {
  id: string;
  creatorId: number;
  creatorName: string;
  caption: string;
  videoUrl: string;
  poster: string;
  tipTotal: number;
  commentCount: number;
  createdAt: Date;
};
type ReelCommentRow = { id: number; reelId: string; userId: number; displayName: string; body: string; createdAt: Date };
type ReelTipRow = {
  id: number;
  reelId: string;
  senderId: number;
  recipientId: number;
  amount: number;
  recipientAmount: number;
  platformAmount: number;
  charityAmount: number;
  clientRequestId: string;
  createdAt: Date;
};
type JukeboxItemRow = {
  id: number;
  roomId: number;
  queuedBy: number;
  title: string;
  mediaUrl: string;
  upvotes: number;
  boostSky444t: number;
  score: number;
  bumped: boolean;
  status: "playing" | "queued" | "played";
  createdAt: Date;
};
type JukeboxTipRow = {
  id: number;
  roomId: number;
  itemId: number | null;
  senderId: number;
  amount: number;
  recipientAmount: number;
  platformAmount: number;
  charityAmount: number;
  action: "queue" | "bump" | "boost";
  clientRequestId: string;
  createdAt: Date;
};
type VipClubRow = {
  id: number;
  creatorId: number;
  name: string;
  perks: string[];
  monthlyPassSky444t: number;
  createdAt: Date;
};
type VipMemberRow = {
  id: number;
  clubId: number;
  creatorId: number;
  userId: number;
  amount: number;
  creatorAmount: number;
  charityAmount: number;
  clientRequestId: string;
  createdAt: Date;
};
type VipUpdateRow = { id: number; clubId: number; creatorId: number; body: string; createdAt: Date };

const memory = {
  seeded: false,
  nextRoomId: 1,
  nextMemberId: 1,
  nextChatId: 1,
  nextReactionId: 1,
  nextSignalId: 1,
  nextTipId: 1,
  nextCommentId: 1,
  nextReelTipId: 1,
  nextJukeboxId: 1,
  nextJukeboxTipId: 1,
  nextVoteId: 1,
  nextClubId: 1,
  nextMembershipId: 1,
  nextUpdateId: 1,
  rooms: [] as RoomRow[],
  members: [] as MemberRow[],
  chat: [] as ChatRow[],
  reactions: [] as ReactionRow[],
  signals: [] as SignalRow[],
  roomTips: [] as TipRow[],
  reels: [] as ReelRow[],
  reelComments: [] as ReelCommentRow[],
  reelTips: [] as ReelTipRow[],
  jukebox: [] as JukeboxItemRow[],
  jukeboxTips: [] as JukeboxTipRow[],
  votes: [] as Array<{ id: number; itemId: number; userId: number }>,
  clubs: [] as VipClubRow[],
  memberships: [] as VipMemberRow[],
  updates: [] as VipUpdateRow[],
};

async function withDb<T>(fn: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>, fallback: T): Promise<T> {
  try {
    const db = await getDb();
    if (!db) return fallback;
    return await fn(db);
  } catch {
    return fallback;
  }
}

function slugify(title: string) {
  const base = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "hangout";
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}

function recount(room: RoomRow) {
  const members = memory.members.filter((member) => member.roomId === room.id);
  room.speakerCount = members.filter((member) => member.role === "host" || member.role === "speaker").length;
  room.listenerCount = members.filter((member) => member.role === "listener" || member.role === "hand_raised").length;
}

function roomPublic(room: RoomRow) {
  recount(room);
  return { ...room, disclaimer: HANGOUT_DISCLAIMER };
}

export function resetSprint79MemoryForTests() {
  memory.seeded = false;
  memory.nextRoomId = 1;
  memory.nextMemberId = 1;
  memory.nextChatId = 1;
  memory.nextReactionId = 1;
  memory.nextSignalId = 1;
  memory.nextTipId = 1;
  memory.nextCommentId = 1;
  memory.nextReelTipId = 1;
  memory.nextJukeboxId = 1;
  memory.nextJukeboxTipId = 1;
  memory.nextVoteId = 1;
  memory.nextClubId = 1;
  memory.nextMembershipId = 1;
  memory.nextUpdateId = 1;
  memory.rooms = [];
  memory.members = [];
  memory.chat = [];
  memory.reactions = [];
  memory.signals = [];
  memory.roomTips = [];
  memory.reels = [];
  memory.reelComments = [];
  memory.reelTips = [];
  memory.jukebox = [];
  memory.jukeboxTips = [];
  memory.votes = [];
  memory.clubs = [];
  memory.memberships = [];
  memory.updates = [];
}

export async function ensureSprint79Seed() {
  if (memory.seeded && memory.rooms.length > 0) return;
  if (memory.rooms.length === 0) {
    for (const demo of DEMO_HANGOUT_ROOMS) {
      const room: RoomRow = {
        id: memory.nextRoomId++,
        slug: demo.slug,
        title: demo.title,
        topic: demo.topic,
        category: demo.category,
        hostUserId: 1,
        hostName: demo.hostName,
        ageGated: hangoutRequiresAgeGate(demo.category),
        jukeboxSplit: hangoutUsesCharityJukeboxSplit(demo.category) ? "charity" : "creator",
        listenerCount: 3,
        speakerCount: 1,
        tipTotal: 0,
        status: "live",
        createdAt: new Date(),
      };
      memory.rooms.push(room);
      memory.members.push({
        id: memory.nextMemberId++,
        roomId: room.id,
        userId: 1,
        displayName: demo.hostName,
        role: "host",
        ageConfirmed: true,
        joinedAt: new Date(),
      });
      memory.jukebox.push({
        id: memory.nextJukeboxId++,
        roomId: room.id,
        queuedBy: 1,
        title: room.category === "Music & Jukebox" ? "Sky lo-fi night pad" : "Lounge lo-fi pad",
        mediaUrl: "lofi://sky-pad",
        upvotes: 2,
        boostSky444t: 0,
        score: 2,
        bumped: false,
        status: "playing",
        createdAt: new Date(),
      });
      memory.jukebox.push({
        id: memory.nextJukeboxId++,
        roomId: room.id,
        queuedBy: 1,
        title: "Watch-together afterhours loop",
        mediaUrl: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
        upvotes: 1,
        boostSky444t: 0,
        score: 1,
        bumped: false,
        status: "queued",
        createdAt: new Date(),
      });
      await withDb(async (db) => {
        await db.insert(hangoutRooms).values({
          slug: room.slug,
          title: room.title,
          topic: room.topic,
          category: room.category,
          hostUserId: room.hostUserId,
          hostName: room.hostName,
          ageGated: room.ageGated,
          jukeboxSplit: room.jukeboxSplit,
          listenerCount: room.listenerCount,
          speakerCount: room.speakerCount,
          tipTotal: 0,
          status: "live",
        });
        return true;
      }, false);
    }
  }
  if (memory.reels.length === 0) {
    for (const demo of DEMO_SKY_REELS) {
      memory.reels.push({
        ...demo,
        tipTotal: 0,
        commentCount: 0,
        createdAt: new Date(),
      });
      await withDb(async (db) => {
        await db.insert(skyReels).values({
          id: demo.id,
          creatorId: demo.creatorId,
          creatorName: demo.creatorName,
          caption: demo.caption,
          videoUrl: demo.videoUrl,
          poster: demo.poster,
          tipTotal: 0,
          commentCount: 0,
        });
        return true;
      }, false);
    }
  }
  if (!memory.clubs.some((club) => club.creatorId === 1)) {
    memory.clubs.push({
      id: memory.nextClubId++,
      creatorId: 1,
      name: "Sky444 VIP Lounge",
      perks: ["VIP Supporter Badge", "VIP-only hangout lounge notes", "Top supporter leaderboard"],
      monthlyPassSky444t: 50,
      createdAt: new Date(),
    });
  }
  memory.seeded = true;
}

function findRoom(roomId: number) {
  return memory.rooms.find((room) => room.id === roomId && room.status === "live") ?? null;
}

function findMember(roomId: number, userId: number) {
  return memory.members.find((member) => member.roomId === roomId && member.userId === userId) ?? null;
}

export async function listHangoutRooms(category?: string) {
  await ensureSprint79Seed();
  const rooms = memory.rooms
    .filter((room) => room.status === "live")
    .filter((room) => !category || category === "All" || room.category === category)
    .map(roomPublic);
  return { rooms, categories: ["All", "Chill", "Music & Jukebox", "Gaming & Charity", "Tech & Sky School", "Litty Lounge 21+"], disclaimer: HANGOUT_DISCLAIMER };
}

export async function createHangoutRoom(input: {
  hostUserId: number;
  hostName: string;
  title: string;
  topic: string;
  category: string;
}) {
  await ensureSprint79Seed();
  if (!isHangoutCategory(input.category)) return { success: false as const, message: "Unknown hangout category." };
  const title = sanitizeHangoutText(input.title, 120);
  const topic = sanitizeHangoutText(input.topic, 240);
  if (title.length < 3) return { success: false as const, message: "Room title must be at least 3 characters." };
  const room: RoomRow = {
    id: memory.nextRoomId++,
    slug: slugify(title),
    title,
    topic: topic || "Drop in and hang out.",
    category: input.category,
    hostUserId: input.hostUserId,
    hostName: sanitizeHangoutText(input.hostName, 80) || `user-${input.hostUserId}`,
    ageGated: hangoutRequiresAgeGate(input.category),
    jukeboxSplit: hangoutUsesCharityJukeboxSplit(input.category) ? "charity" : "creator",
    listenerCount: 0,
    speakerCount: 1,
    tipTotal: 0,
    status: "live",
    createdAt: new Date(),
  };
  memory.rooms.unshift(room);
  memory.members.push({
    id: memory.nextMemberId++,
    roomId: room.id,
    userId: input.hostUserId,
    displayName: room.hostName,
    role: "host",
    ageConfirmed: true,
    joinedAt: new Date(),
  });
  memory.jukebox.push({
    id: memory.nextJukeboxId++,
    roomId: room.id,
    queuedBy: input.hostUserId,
    title: "Lounge lo-fi pad",
    mediaUrl: "lofi://sky-pad",
    upvotes: 0,
    boostSky444t: 0,
    score: 0,
    bumped: false,
    status: "playing",
    createdAt: new Date(),
  });
  await withDb(async (db) => {
    await db.insert(hangoutRooms).values({
      slug: room.slug,
      title: room.title,
      topic: room.topic,
      category: room.category,
      hostUserId: room.hostUserId,
      hostName: room.hostName,
      ageGated: room.ageGated,
      jukeboxSplit: room.jukeboxSplit,
    });
    return true;
  }, false);
  return { success: true as const, room: roomPublic(room) };
}

export async function getHangoutRoom(roomId: number, viewerId?: number | null) {
  await ensureSprint79Seed();
  const room = findRoom(roomId);
  if (!room) return { success: false as const, message: "Hangout room was not found." };
  const members = memory.members.filter((member) => member.roomId === roomId);
  const viewer = viewerId ? findMember(roomId, viewerId) : null;
  return {
    success: true as const,
    room: roomPublic(room),
    members,
    chat: memory.chat.filter((row) => row.roomId === roomId).slice(-50),
    reactions: memory.reactions.filter((row) => row.roomId === roomId).slice(-24),
    viewer,
    jukebox: await getJukeboxState(roomId),
    disclaimer: HANGOUT_DISCLAIMER,
  };
}

export async function joinHangoutRoom(input: {
  roomId: number;
  userId: number;
  displayName: string;
  ageConfirmed?: boolean;
}) {
  await ensureSprint79Seed();
  const room = findRoom(input.roomId);
  if (!room) return { success: false as const, message: "Hangout room was not found." };
  if (room.ageGated && !input.ageConfirmed) {
    return { success: false as const, message: "Litty Lounge hangouts require a 21+ age confirmation." };
  }
  const existing = findMember(input.roomId, input.userId);
  if (existing) {
    if (input.ageConfirmed) existing.ageConfirmed = true;
    return { success: true as const, member: existing, room: roomPublic(room), alreadyJoined: true };
  }
  const member: MemberRow = {
    id: memory.nextMemberId++,
    roomId: input.roomId,
    userId: input.userId,
    displayName: sanitizeHangoutText(input.displayName, 80) || `user-${input.userId}`,
    role: input.userId === room.hostUserId ? "host" : "listener",
    ageConfirmed: Boolean(input.ageConfirmed) || !room.ageGated,
    joinedAt: new Date(),
  };
  memory.members.push(member);
  recount(room);
  await withDb(async (db) => {
    await db.insert(hangoutMembers).values({
      roomId: member.roomId,
      userId: member.userId,
      displayName: member.displayName,
      role: member.role,
      ageConfirmed: member.ageConfirmed,
    });
    return true;
  }, false);
  return { success: true as const, member, room: roomPublic(room), alreadyJoined: false };
}

export async function leaveHangoutRoom(roomId: number, userId: number) {
  const room = findRoom(roomId);
  if (!room) return { success: false as const, message: "Hangout room was not found." };
  memory.members = memory.members.filter((member) => !(member.roomId === roomId && member.userId === userId && member.role !== "host"));
  recount(room);
  return { success: true as const, room: roomPublic(room) };
}

export async function raiseHangoutHand(roomId: number, userId: number) {
  const room = findRoom(roomId);
  if (!room) return { success: false as const, message: "Hangout room was not found." };
  const member = findMember(roomId, userId);
  if (!member) return { success: false as const, message: "Join the room before raising a hand." };
  if (member.role === "host" || member.role === "speaker") {
    return { success: true as const, member, promoted: false, room: roomPublic(room) };
  }
  recount(room);
  if (room.speakerCount < HANGOUT_SPEAKER_SEATS) {
    member.role = "speaker";
    recount(room);
    return { success: true as const, member, promoted: true, room: roomPublic(room) };
  }
  member.role = "hand_raised";
  recount(room);
  return { success: true as const, member, promoted: false, room: roomPublic(room) };
}

export async function sendHangoutReaction(roomId: number, userId: number, emoji: string) {
  if (!isHangoutReaction(emoji)) return { success: false as const, message: "Unknown reaction." };
  const member = findMember(roomId, userId);
  if (!member) return { success: false as const, message: "Join the room before reacting." };
  const row: ReactionRow = { id: memory.nextReactionId++, roomId, userId, emoji, createdAt: new Date() };
  memory.reactions.push(row);
  await withDb(async (db) => {
    await db.insert(hangoutReactions).values({ roomId, userId, emoji });
    return true;
  }, false);
  return { success: true as const, reaction: row };
}

export async function sendHangoutChat(roomId: number, userId: number, body: string) {
  const member = findMember(roomId, userId);
  if (!member) return { success: false as const, message: "Join the room before chatting." };
  const clean = sanitizeHangoutText(body, 240);
  if (!clean) return { success: false as const, message: "Chat message cannot be empty." };
  const row: ChatRow = {
    id: memory.nextChatId++,
    roomId,
    userId,
    displayName: member.displayName,
    body: clean,
    createdAt: new Date(),
  };
  memory.chat.push(row);
  await withDb(async (db) => {
    await db.insert(hangoutChatMessages).values({ roomId, userId, displayName: member.displayName, body: clean });
    return true;
  }, false);
  return { success: true as const, message: row };
}

async function applySplitTransfer(senderId: number, recipientId: number, amount: number, recipientShare: number, reason: string, ref: string) {
  await ensureSocialSandboxCredits(senderId);
  const debit = await debitSky444t(senderId, amount, reason, ref);
  if (!debit.success) return debit;
  if (recipientShare > 0 && recipientId !== senderId) {
    await creditSky444t(recipientId, recipientShare, `${reason}Received`, String(senderId));
  }
  return { success: true as const, balance: debit.balance };
}

export async function tipHangoutRoom(input: {
  roomId: number;
  senderId: number;
  amount: number;
  clientRequestId: string;
}) {
  const room = findRoom(input.roomId);
  if (!room) return { success: false as const, message: "Hangout room was not found." };
  if (input.senderId === room.hostUserId) return { success: false as const, message: "You cannot tip yourself." };
  const existing = memory.roomTips.find((tip) => tip.senderId === input.senderId && tip.clientRequestId === input.clientRequestId);
  if (existing) return { success: true as const, tip: existing, split: { amount: existing.amount, recipient: existing.recipientAmount, platform: existing.platformAmount, charity: existing.charityAmount }, idempotent: true, room: roomPublic(room) };
  let split;
  try {
    split = splitHangoutTip(input.amount);
  } catch (error) {
    return { success: false as const, message: error instanceof Error ? error.message : "Invalid tip amount." };
  }
  const transfer = await applySplitTransfer(input.senderId, room.hostUserId, split.amount, split.recipient, "hangoutTip", `${room.id}`);
  if (!transfer.success) return transfer;
  const tip: TipRow = {
    id: memory.nextTipId++,
    roomId: room.id,
    senderId: input.senderId,
    recipientId: room.hostUserId,
    amount: split.amount,
    recipientAmount: split.recipient,
    platformAmount: split.platform,
    charityAmount: split.charity,
    clientRequestId: input.clientRequestId,
    createdAt: new Date(),
  };
  memory.roomTips.push(tip);
  room.tipTotal += split.amount;
  await withDb(async (db) => {
    await db.insert(hangoutRoomTips).values(tip);
    return true;
  }, false);
  return { success: true as const, tip, split, idempotent: false, room: roomPublic(room), disclaimer: HANGOUT_DISCLAIMER };
}

export async function postHangoutSignal(input: { roomId: number; senderId: number; targetId?: number | null; kind: string; payload: string }) {
  const member = findMember(input.roomId, input.senderId);
  if (!member) return { success: false as const, message: "Join the room before signaling." };
  const row: SignalRow = {
    id: memory.nextSignalId++,
    roomId: input.roomId,
    senderId: input.senderId,
    targetId: input.targetId ?? null,
    kind: input.kind,
    payload: input.payload.slice(0, 20_000),
    createdAt: new Date(),
  };
  memory.signals.push(row);
  await withDb(async (db) => {
    await db.insert(hangoutSignals).values({
      roomId: row.roomId,
      senderId: row.senderId,
      targetId: row.targetId,
      kind: row.kind,
      payload: row.payload,
    });
    return true;
  }, false);
  return { success: true as const, signal: row };
}

export async function listHangoutSignals(roomId: number, userId: number, afterId = 0) {
  const member = findMember(roomId, userId);
  if (!member) return [];
  return memory.signals.filter((signal) => signal.roomId === roomId && signal.id > afterId && signal.senderId !== userId && (signal.targetId == null || signal.targetId === userId));
}

export async function listSkyReels() {
  await ensureSprint79Seed();
  return { reels: memory.reels, disclaimer: HANGOUT_DISCLAIMER };
}

export async function listReelComments(reelId: string) {
  await ensureSprint79Seed();
  return memory.reelComments.filter((comment) => comment.reelId === reelId).slice(-40);
}

export async function addReelComment(input: { reelId: string; userId: number; displayName: string; body: string }) {
  await ensureSprint79Seed();
  const reel = memory.reels.find((row) => row.id === input.reelId);
  if (!reel) return { success: false as const, message: "Reel was not found." };
  const body = sanitizeHangoutText(input.body, 240);
  if (!body) return { success: false as const, message: "Comment cannot be empty." };
  const row: ReelCommentRow = {
    id: memory.nextCommentId++,
    reelId: input.reelId,
    userId: input.userId,
    displayName: sanitizeHangoutText(input.displayName, 80) || `user-${input.userId}`,
    body,
    createdAt: new Date(),
  };
  memory.reelComments.push(row);
  reel.commentCount += 1;
  await withDb(async (db) => {
    await db.insert(skyReelComments).values({ reelId: row.reelId, userId: row.userId, displayName: row.displayName, body: row.body });
    return true;
  }, false);
  return { success: true as const, comment: row, reel };
}

export async function tipReelExplosion(input: { reelId: string; senderId: number; amount: number; clientRequestId: string }) {
  await ensureSprint79Seed();
  const reel = memory.reels.find((row) => row.id === input.reelId);
  if (!reel) return { success: false as const, message: "Reel was not found." };
  if (input.senderId === reel.creatorId) return { success: false as const, message: "You cannot tip yourself." };
  const existing = memory.reelTips.find((tip) => tip.senderId === input.senderId && tip.clientRequestId === input.clientRequestId);
  if (existing) {
    return { success: true as const, tip: existing, split: { amount: existing.amount, recipient: existing.recipientAmount, platform: existing.platformAmount, charity: existing.charityAmount }, idempotent: true, reel };
  }
  let split;
  try {
    split = splitHangoutTip(input.amount);
  } catch (error) {
    return { success: false as const, message: error instanceof Error ? error.message : "Invalid tip amount." };
  }
  const transfer = await applySplitTransfer(input.senderId, reel.creatorId, split.amount, split.recipient, "reelTipExplosion", reel.id);
  if (!transfer.success) return transfer;
  const tip: ReelTipRow = {
    id: memory.nextReelTipId++,
    reelId: reel.id,
    senderId: input.senderId,
    recipientId: reel.creatorId,
    amount: split.amount,
    recipientAmount: split.recipient,
    platformAmount: split.platform,
    charityAmount: split.charity,
    clientRequestId: input.clientRequestId,
    createdAt: new Date(),
  };
  memory.reelTips.push(tip);
  reel.tipTotal += split.amount;
  await withDb(async (db) => {
    await db.insert(skyReelTips).values(tip);
    return true;
  }, false);
  return { success: true as const, tip, split, idempotent: false, reel, disclaimer: HANGOUT_DISCLAIMER };
}

export async function getJukeboxState(roomId: number) {
  await ensureSprint79Seed();
  const room = findRoom(roomId);
  if (!room) return { success: false as const, message: "Hangout room was not found." };
  const items = memory.jukebox.filter((item) => item.roomId === roomId && item.status !== "played");
  const ordered = orderJukeboxQueue(items);
  return {
    success: true as const,
    roomId,
    splitMode: room.jukeboxSplit,
    nowPlaying: ordered.find((item) => item.status === "playing") ?? null,
    queue: ordered.filter((item) => item.status === "queued"),
    disclaimer: HANGOUT_DISCLAIMER,
  };
}

export async function upvoteJukeboxItem(itemId: number, userId: number) {
  const item = memory.jukebox.find((row) => row.id === itemId);
  if (!item || item.status === "played") return { success: false as const, message: "Queue item was not found." };
  if (memory.votes.some((vote) => vote.itemId === itemId && vote.userId === userId)) {
    return { success: true as const, item, alreadyVoted: true, state: await getJukeboxState(item.roomId) };
  }
  memory.votes.push({ id: memory.nextVoteId++, itemId, userId });
  item.upvotes += 1;
  item.score = jukeboxScore(item.upvotes, item.boostSky444t);
  await withDb(async (db) => {
    await db.insert(jukeboxVotes).values({ itemId, userId });
    return true;
  }, false);
  return { success: true as const, item, alreadyVoted: false, state: await getJukeboxState(item.roomId) };
}

async function chargeJukeboxTip(input: {
  roomId: number;
  senderId: number;
  amount: number;
  action: "queue" | "bump" | "boost";
  clientRequestId: string;
  itemId?: number | null;
}) {
  const room = findRoom(input.roomId);
  if (!room) return { success: false as const, message: "Hangout room was not found." };
  const existing = memory.jukeboxTips.find((tip) => tip.senderId === input.senderId && tip.clientRequestId === input.clientRequestId);
  if (existing) {
    return {
      success: true as const,
      tip: existing,
      split: { amount: existing.amount, recipient: existing.recipientAmount, platform: existing.platformAmount, charity: existing.charityAmount },
      idempotent: true,
      state: await getJukeboxState(room.id),
    };
  }
  let split;
  try {
    split = splitJukeboxTip(input.amount, room.jukeboxSplit);
  } catch (error) {
    return { success: false as const, message: error instanceof Error ? error.message : "Invalid tip amount." };
  }
  const recipientShare = room.jukeboxSplit === "charity" ? 0 : split.recipient;
  const transfer = await applySplitTransfer(input.senderId, room.hostUserId, split.amount, recipientShare, "jukeboxTip", `${room.id}:${input.action}`);
  if (!transfer.success) return transfer;
  const tip: JukeboxTipRow = {
    id: memory.nextJukeboxTipId++,
    roomId: room.id,
    itemId: input.itemId ?? null,
    senderId: input.senderId,
    amount: split.amount,
    recipientAmount: recipientShare,
    platformAmount: split.platform,
    charityAmount: split.charity,
    action: input.action,
    clientRequestId: input.clientRequestId,
    createdAt: new Date(),
  };
  memory.jukeboxTips.push(tip);
  await withDb(async (db) => {
    await db.insert(jukeboxTips).values({
      roomId: tip.roomId,
      itemId: tip.itemId,
      senderId: tip.senderId,
      amount: tip.amount,
      recipientAmount: tip.recipientAmount,
      platformAmount: tip.platformAmount,
      charityAmount: tip.charityAmount,
      action: tip.action,
      clientRequestId: tip.clientRequestId,
    });
    return true;
  }, false);
  return { success: true as const, tip, split, idempotent: false, room };
}

export async function tipJukeboxQueue(input: {
  roomId: number;
  senderId: number;
  title: string;
  mediaUrl: string;
  amount?: number;
  clientRequestId: string;
}) {
  const title = sanitizeJukeboxTitle(input.title);
  const mediaUrl = sanitizeJukeboxUrl(input.mediaUrl);
  if (!title) return { success: false as const, message: "Track title is required." };
  if (!mediaUrl) return { success: false as const, message: "Track URL must be a clean https YouTube, Spotify, SoundCloud, or lofi:// link." };
  const amount = input.amount ?? JUKEBOX_QUEUE_TIP;
  const charged = await chargeJukeboxTip({ ...input, amount, action: "queue" });
  if (!charged.success) return charged;
  if (charged.idempotent) return { ...charged, item: memory.jukebox.find((row) => row.id === charged.tip.itemId) ?? null };
  const item: JukeboxItemRow = {
    id: memory.nextJukeboxId++,
    roomId: input.roomId,
    queuedBy: input.senderId,
    title,
    mediaUrl,
    upvotes: 0,
    boostSky444t: amount,
    score: jukeboxScore(0, amount),
    bumped: false,
    status: "queued",
    createdAt: new Date(),
  };
  memory.jukebox.push(item);
  charged.tip.itemId = item.id;
  await withDb(async (db) => {
    await db.insert(jukeboxQueueItems).values({
      roomId: item.roomId,
      queuedBy: item.queuedBy,
      title: item.title,
      mediaUrl: item.mediaUrl,
      boostSky444t: item.boostSky444t,
      score: item.score,
      status: item.status,
    });
    return true;
  }, false);
  return { success: true as const, item, tip: charged.tip, split: charged.split, idempotent: false, state: await getJukeboxState(input.roomId) };
}

export async function bumpJukeboxItem(input: { itemId: number; senderId: number; amount?: number; clientRequestId: string }) {
  const item = memory.jukebox.find((row) => row.id === input.itemId && row.status === "queued");
  if (!item) return { success: false as const, message: "Queued track was not found." };
  const amount = input.amount ?? JUKEBOX_BUMP_TIP;
  const charged = await chargeJukeboxTip({
    roomId: item.roomId,
    senderId: input.senderId,
    amount,
    action: "bump",
    clientRequestId: input.clientRequestId,
    itemId: item.id,
  });
  if (!charged.success) return charged;
  if (!charged.idempotent) {
    item.bumped = true;
    item.boostSky444t += amount;
    item.score = jukeboxScore(item.upvotes, item.boostSky444t);
  }
  return { success: true as const, item, tip: charged.tip, split: charged.split, idempotent: charged.idempotent, state: await getJukeboxState(item.roomId) };
}

export async function boostJukeboxItem(input: { itemId: number; senderId: number; amount: number; clientRequestId: string }) {
  const item = memory.jukebox.find((row) => row.id === input.itemId && row.status !== "played");
  if (!item) return { success: false as const, message: "Queue item was not found." };
  const charged = await chargeJukeboxTip({
    roomId: item.roomId,
    senderId: input.senderId,
    amount: input.amount,
    action: "boost",
    clientRequestId: input.clientRequestId,
    itemId: item.id,
  });
  if (!charged.success) return charged;
  if (!charged.idempotent) {
    item.boostSky444t += input.amount;
    item.score = jukeboxScore(item.upvotes, item.boostSky444t);
  }
  return { success: true as const, item, tip: charged.tip, split: charged.split, idempotent: charged.idempotent, state: await getJukeboxState(item.roomId) };
}

export async function configureVipClub(input: { creatorId: number; name: string; perks: string[]; monthlyPassSky444t: number }) {
  await ensureSprint79Seed();
  const name = sanitizeHangoutText(input.name, 80);
  const perks = input.perks.map((perk) => sanitizeHangoutText(perk, 80)).filter(Boolean).slice(0, 8);
  if (name.length < 3) return { success: false as const, message: "VIP Club name must be at least 3 characters." };
  if (!Number.isInteger(input.monthlyPassSky444t) || input.monthlyPassSky444t < 1) {
    return { success: false as const, message: "Monthly pass must be a positive whole SKY444T amount." };
  }
  let club = memory.clubs.find((row) => row.creatorId === input.creatorId);
  if (club) {
    club.name = name;
    club.perks = perks.length ? perks : club.perks;
    club.monthlyPassSky444t = input.monthlyPassSky444t;
  } else {
    club = {
      id: memory.nextClubId++,
      creatorId: input.creatorId,
      name,
      perks: perks.length ? perks : ["VIP Supporter Badge", "VIP lounge feed"],
      monthlyPassSky444t: input.monthlyPassSky444t,
      createdAt: new Date(),
    };
    memory.clubs.push(club);
  }
  await withDb(async (db) => {
    await db.insert(creatorVipClubs).values({
      creatorId: club!.creatorId,
      name: club!.name,
      perksJson: JSON.stringify(club!.perks),
      monthlyPassSky444t: club!.monthlyPassSky444t,
    });
    return true;
  }, false);
  return { success: true as const, club };
}

export async function getVipClub(creatorId: number, viewerId?: number | null) {
  await ensureSprint79Seed();
  const club = memory.clubs.find((row) => row.creatorId === creatorId) ?? null;
  if (!club) return { success: false as const, message: "This creator has not opened a VIP Club yet." };
  const membership = viewerId ? memory.memberships.find((row) => row.clubId === club.id && row.userId === viewerId) ?? null : null;
  const leaderboard = memory.memberships
    .filter((row) => row.clubId === club.id)
    .slice()
    .sort((a, b) => b.amount - a.amount || a.id - b.id)
    .slice(0, 10)
    .map((row, index) => ({ rank: index + 1, userId: row.userId, amount: row.amount }));
  return {
    success: true as const,
    club,
    membership,
    badge: membership ? "VIP Supporter" : null,
    leaderboard,
    disclaimer: HANGOUT_DISCLAIMER,
  };
}

export async function joinVipClub(input: { creatorId: number; userId: number; clientRequestId: string }) {
  await ensureSprint79Seed();
  if (input.creatorId === input.userId) return { success: false as const, message: "Creators already host their own VIP Club." };
  const club = memory.clubs.find((row) => row.creatorId === input.creatorId);
  if (!club) return { success: false as const, message: "This creator has not opened a VIP Club yet." };
  const existingMember = memory.memberships.find((row) => row.clubId === club.id && row.userId === input.userId);
  if (existingMember) {
    return { success: true as const, membership: existingMember, club, alreadyMember: true, badge: "VIP Supporter", split: { amount: existingMember.amount, creator: existingMember.creatorAmount, charity: existingMember.charityAmount } };
  }
  const existingRequest = memory.memberships.find((row) => row.userId === input.userId && row.clientRequestId === input.clientRequestId);
  if (existingRequest) {
    return { success: true as const, membership: existingRequest, club, alreadyMember: true, badge: "VIP Supporter", split: { amount: existingRequest.amount, creator: existingRequest.creatorAmount, charity: existingRequest.charityAmount } };
  }
  const split = splitVipPass(club.monthlyPassSky444t);
  const transfer = await applySplitTransfer(input.userId, club.creatorId, split.amount, split.creator, "vipClubPass", String(club.id));
  if (!transfer.success) return transfer;
  const membership: VipMemberRow = {
    id: memory.nextMembershipId++,
    clubId: club.id,
    creatorId: club.creatorId,
    userId: input.userId,
    amount: split.amount,
    creatorAmount: split.creator,
    charityAmount: split.charity,
    clientRequestId: input.clientRequestId,
    createdAt: new Date(),
  };
  memory.memberships.push(membership);
  await withDb(async (db) => {
    await db.insert(creatorVipMemberships).values(membership);
    return true;
  }, false);
  return { success: true as const, membership, club, alreadyMember: false, badge: "VIP Supporter", split, disclaimer: HANGOUT_DISCLAIMER };
}

export async function listVipFeed(creatorId: number, viewerId: number) {
  const access = await getVipClub(creatorId, viewerId);
  if (!access.success) return access;
  if (!access.membership && viewerId !== creatorId) {
    return { success: false as const, message: "VIP Club updates are locked until you join." };
  }
  return {
    success: true as const,
    club: access.club,
    updates: memory.updates.filter((row) => row.clubId === access.club.id).slice(-30),
    badge: access.badge ?? (viewerId === creatorId ? "VIP Host" : null),
  };
}

export async function postVipUpdate(creatorId: number, body: string) {
  const club = memory.clubs.find((row) => row.creatorId === creatorId);
  if (!club) return { success: false as const, message: "Configure a VIP Club before posting updates." };
  const clean = sanitizeHangoutText(body, 500);
  if (!clean) return { success: false as const, message: "Update cannot be empty." };
  const row: VipUpdateRow = { id: memory.nextUpdateId++, clubId: club.id, creatorId, body: clean, createdAt: new Date() };
  memory.updates.push(row);
  await withDb(async (db) => {
    await db.insert(creatorVipUpdates).values({ clubId: club.id, creatorId, body: clean });
    return true;
  }, false);
  return { success: true as const, update: row };
}

export async function listVipClubs() {
  await ensureSprint79Seed();
  return memory.clubs;
}

function utcMidnight(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export async function summarizeTipsToday(now = new Date()) {
  await ensureSprint79Seed();
  const start = utcMidnight(now);
  const dbTotals = await withDb(async (db) => {
    const hangoutRows = await db.select().from(hangoutRoomTips);
    const reelRows = await db.select().from(skyReelTips);
    const hangoutToday = hangoutRows.filter((row) => row.createdAt >= start);
    const reelToday = reelRows.filter((row) => row.createdAt >= start);
    return {
      count: hangoutToday.length + reelToday.length,
      amountSky444t:
        hangoutToday.reduce((sum, row) => sum + row.amount, 0) +
        reelToday.reduce((sum, row) => sum + row.amount, 0),
    };
  }, null as { count: number; amountSky444t: number } | null);

  if (dbTotals) return dbTotals;

  const hangoutToday = memory.roomTips.filter((tip) => tip.createdAt >= start);
  const reelToday = memory.reelTips.filter((tip) => tip.createdAt >= start);
  return {
    count: hangoutToday.length + reelToday.length,
    amountSky444t:
      hangoutToday.reduce((sum, tip) => sum + tip.amount, 0) +
      reelToday.reduce((sum, tip) => sum + tip.amount, 0),
  };
}
