import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  IMAGEBOARD_AUTO_HIDE_REPORTS,
  IMAGEBOARD_SEED,
  LITTY_ROTATION_TTL_MS,
  LITTY_STARTER_THREADS,
  extractQuoteIds,
  isImageboardSlug,
  isLittyBoard,
  isLittyVisitorKey,
  normalizeLittyFlair,
  tripcodeFromFingerprint,
  validateBoardContent,
  validateBoardMedia,
  validateLittyLoungeContent,
} from "@shared/imageboards";
import { getDb } from "./db";
import {
  imageboardPosts,
  imageboardReports,
  imageboardThreads,
  imageboards,
  pgpIdentities,
} from "../drizzle/schema";
import { imageboardReactions, littyLoungePresence } from "../drizzle/schema-extended";
import { BOARD_REACTIONS, isBoardReaction, type BoardReaction } from "@shared/engagement";

export type BoardActor = {
  userId: number | null;
  role?: string | null;
  fingerprint?: string | null;
  username?: string | null;
};

type MemoryBoard = { id: number; slug: string; path: string; title: string; description: string };
type MemoryThread = {
  id: number;
  boardId: number;
  opPostId: number | null;
  subject: string;
  replyCount: number;
  imageCount: number;
  lastBumpAt: Date;
  hidden: boolean;
  flair: string | null;
  createdAt: Date;
};
type MemoryPost = {
  id: number;
  boardId: number;
  threadId: number;
  authorUserId: number | null;
  displayName: string;
  tripcode: string | null;
  content: string;
  mediaUrl: string | null;
  mediaMime: string | null;
  sage: boolean;
  hidden: boolean;
  reportCount: number;
  isPulseHost: boolean;
  authorBadge: string | null;
  createdAt: Date;
};
type MemoryReport = {
  id: number;
  postId: number;
  reporterUserId: number | null;
  reason: string;
  details: string | null;
  status: "pending" | "reviewed" | "actioned" | "dismissed";
  createdAt: Date;
};

const memory = {
  seeded: false,
  boards: [] as MemoryBoard[],
  threads: [] as MemoryThread[],
  posts: [] as MemoryPost[],
  reports: [] as MemoryReport[],
  reactions: [] as Array<{ id: number; postId: number; userId: number | null; reaction: BoardReaction; createdAt: Date }>,
  presence: [] as Array<{ visitorKey: string; active: boolean; lastSeenAt: Date }>,
  nextBoard: 1,
  nextThread: 1,
  nextPost: 1,
  nextReport: 1,
  nextReaction: 1,
};

export type CatalogSort = "hot" | "new" | "top";

function hoursSince(date: Date) {
  return Math.max(1, (Date.now() - date.getTime()) / 3_600_000);
}

function sortCatalogThreads<T extends { id: number; replyCount: number; lastBumpAt: Date; createdAt: Date }>(threads: T[], sort: CatalogSort) {
  return [...threads].sort((a, b) => {
    if (sort === "new") return b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id;
    if (sort === "top") return b.replyCount - a.replyCount || b.lastBumpAt.getTime() - a.lastBumpAt.getTime() || b.id - a.id;
    const hotA = a.replyCount / hoursSince(a.lastBumpAt);
    const hotB = b.replyCount / hoursSince(b.lastBumpAt);
    return hotB - hotA || b.lastBumpAt.getTime() - a.lastBumpAt.getTime() || b.id - a.id;
  });
}

async function noteBoardEngagement(userId: number | null | undefined, action: "boardPost" | "boardReply" | "boardReact") {
  if (!userId) return;
  try {
    const engagement = await import("./engagement-store");
    await engagement.safeRecordEngagement(userId, action);
  } catch {
    // Boards stay usable if engagement tables are not migrated yet.
  }
}

async function reactionCounts(postIds: number[]) {
  const empty = new Map<number, Record<BoardReaction, number>>();
  for (const id of postIds) {
    empty.set(id, { "++": 0, fire: 0, based: 0, charity: 0 });
  }
  if (postIds.length === 0) return empty;
  const dbRows = await withDb(async db => db.select().from(imageboardReactions));
  const rows = dbRows ?? memory.reactions;
  for (const row of rows) {
    if (!postIds.includes(row.postId) || !isBoardReaction(row.reaction)) continue;
    const counts = empty.get(row.postId);
    if (counts) counts[row.reaction] += 1;
  }
  return empty;
}

function insertId(result: unknown): number {
  return Number((result as any)?.[0]?.insertId ?? (result as any)?.insertId ?? 0);
}

function isModerator(actor: BoardActor | null | undefined) {
  return actor?.role === "admin" || actor?.role === "moderator";
}

function identityFor(actor: BoardActor | null | undefined, pulse?: { displayName: string } | null) {
  if (pulse?.displayName) {
    return {
      displayName: pulse.displayName,
      tripcode: null,
      authorUserId: null,
      isPulseHost: true,
      authorBadge: "community bot",
    };
  }
  if (actor?.userId && actor.fingerprint) {
    return {
      displayName: actor.username || "PGP user",
      tripcode: tripcodeFromFingerprint(actor.fingerprint),
      authorUserId: actor.userId,
      isPulseHost: false,
      authorBadge: null,
    };
  }
  return { displayName: "Anonymous", tripcode: null, authorUserId: actor?.userId ?? null, isPulseHost: false, authorBadge: null };
}

async function withDb<T>(fn: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>): Promise<T | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    return await fn(db);
  } catch {
    return null;
  }
}

function contentForBoard(slug: string, content: string, hasMedia: boolean) {
  return isLittyBoard(slug) ? validateLittyLoungeContent(content, hasMedia) : validateBoardContent(content, hasMedia);
}

function pushMemoryPost(input: {
  boardId: number;
  threadId: number;
  displayName: string;
  content: string;
  sage?: boolean;
}) {
  const postId = memory.nextPost++;
  memory.posts.push({
    id: postId,
    boardId: input.boardId,
    threadId: input.threadId,
    authorUserId: null,
    displayName: input.displayName,
    tripcode: null,
    content: input.content,
    mediaUrl: null,
    mediaMime: null,
    sage: Boolean(input.sage),
    hidden: false,
    reportCount: 0,
    isPulseHost: false,
    authorBadge: null,
    createdAt: new Date(),
  });
  return postId;
}

function seedMemoryLittyThreads(board: MemoryBoard) {
  if (memory.threads.some(thread => thread.boardId === board.id)) return;
  for (const starter of LITTY_STARTER_THREADS) {
    const threadId = memory.nextThread++;
    const now = new Date();
    const postId = pushMemoryPost({
      boardId: board.id,
      threadId,
      displayName: starter.displayName,
      content: starter.content,
    });
    memory.threads.push({
      id: threadId,
      boardId: board.id,
      opPostId: postId,
      subject: starter.subject,
      replyCount: starter.replies.length,
      imageCount: 0,
      lastBumpAt: now,
      hidden: false,
      flair: starter.flair,
      createdAt: now,
    });
    for (const reply of starter.replies) {
      pushMemoryPost({
        boardId: board.id,
        threadId,
        displayName: reply.displayName,
        content: reply.content.replace(">>OP", `>>${postId}`),
      });
    }
  }
}

function seedMemoryWelcomeThread(board: MemoryBoard) {
  if (memory.threads.some(thread => thread.boardId === board.id)) return;
  const threadId = memory.nextThread++;
  const postId = memory.nextPost++;
  const now = new Date();
  memory.threads.push({
    id: threadId,
    boardId: board.id,
    opPostId: postId,
    subject: `Welcome to ${board.path}`,
    replyCount: 0,
    imageCount: 0,
    lastBumpAt: now,
    hidden: false,
    flair: null,
    createdAt: now,
  });
  memory.posts.push({
    id: postId,
    boardId: board.id,
    threadId,
    authorUserId: null,
    displayName: "Anonymous",
    tripcode: null,
    content: `Lawful ${board.title} board. Keep posts ethical, on-topic, and free of private data.\n>catalog and thread views are live`,
    mediaUrl: null,
    mediaMime: null,
    sage: false,
    hidden: false,
    reportCount: 0,
    isPulseHost: false,
    authorBadge: null,
    createdAt: now,
  });
}

function seedMemory() {
  if (memory.seeded) {
    for (const board of IMAGEBOARD_SEED) {
      if (memory.boards.some(item => item.slug === board.slug)) continue;
      memory.boards.push({
        id: memory.nextBoard++,
        slug: board.slug,
        path: board.path,
        title: board.title,
        description: board.description,
      });
    }
    const litty = memory.boards.find(board => board.slug === "litty");
    if (litty) seedMemoryLittyThreads(litty);
    return;
  }
  memory.boards = IMAGEBOARD_SEED.map((board, index) => ({
    id: index + 1,
    slug: board.slug,
    path: board.path,
    title: board.title,
    description: board.description,
  }));
  memory.nextBoard = memory.boards.length + 1;
  for (const board of memory.boards) {
    if (isLittyBoard(board.slug)) seedMemoryLittyThreads(board);
    else seedMemoryWelcomeThread(board);
  }
  memory.seeded = true;
}

async function seedLittyLoungeThreads(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, boardId: number) {
  const existing = await db.select().from(imageboardThreads).where(eq(imageboardThreads.boardId, boardId));
  const subjects = new Set(existing.map(thread => thread.subject));
  for (const starter of LITTY_STARTER_THREADS) {
    if (subjects.has(starter.subject)) continue;
    const threadInsert = await db.insert(imageboardThreads).values({
      boardId,
      subject: starter.subject,
      replyCount: starter.replies.length,
      imageCount: 0,
      flair: starter.flair,
    });
    const threadId = insertId(threadInsert);
    const postInsert = await db.insert(imageboardPosts).values({
      boardId,
      threadId,
      displayName: starter.displayName,
      content: starter.content,
    });
    const postId = insertId(postInsert);
    await db.update(imageboardThreads).set({ opPostId: postId }).where(eq(imageboardThreads.id, threadId));
    for (const reply of starter.replies) {
      await db.insert(imageboardPosts).values({
        boardId,
        threadId,
        displayName: reply.displayName,
        content: reply.content.replace(">>OP", `>>${postId}`),
      });
    }
  }
}

async function noteBoardReport(postId: number, reason: string, hidden: boolean, actorUserId: number | null) {
  try {
    const trust = await import("./trust-store");
    await trust.appendModlog({
      action: hidden ? "board.hide" : "board.report",
      targetType: "board-post",
      targetId: String(postId),
      reasonCode: reason.slice(0, 48) || "other",
      reason: hidden
        ? `Board post #${postId} hidden after reports (${reason}).`
        : `Board post #${postId} reported for ${reason}.`,
      actorUserId,
    });
  } catch {
    // Reporting still succeeds if the public modlog is unavailable.
  }
}

let seedInFlight: Promise<{ seeded: number; source: "database" | "memory" }> | null = null;

async function seedImageboardsOnce() {
  const dbResult = await withDb(async db => {
    for (const board of IMAGEBOARD_SEED) {
      await db.insert(imageboards).values({
        slug: board.slug,
        path: board.path,
        title: board.title,
        description: board.description,
      }).onDuplicateKeyUpdate({
        set: { path: board.path, title: board.title, description: board.description },
      });
    }
    const rows = await db.select().from(imageboards);
    for (const board of rows) {
      if (isLittyBoard(board.slug)) {
        await seedLittyLoungeThreads(db, board.id);
        continue;
      }
      const [existing] = await db.select().from(imageboardThreads).where(eq(imageboardThreads.boardId, board.id)).limit(1);
      if (existing) continue;
      const threadInsert = await db.insert(imageboardThreads).values({
        boardId: board.id,
        subject: `Welcome to ${board.path}`,
        replyCount: 0,
        imageCount: 0,
      });
      const threadId = insertId(threadInsert);
      const postInsert = await db.insert(imageboardPosts).values({
        boardId: board.id,
        threadId,
        displayName: "Anonymous",
        content: `Lawful ${board.title} board. Keep posts ethical, on-topic, and free of private data.\n>catalog and thread views are live`,
      });
      const postId = insertId(postInsert);
      await db.update(imageboardThreads).set({ opPostId: postId }).where(eq(imageboardThreads.id, threadId));
    }
    return { seeded: rows.length, source: "database" as const };
  });
  if (dbResult) return dbResult;
  seedMemory();
  return { seeded: memory.boards.length, source: "memory" as const };
}

export async function seedImageboards() {
  if (!seedInFlight) {
    seedInFlight = seedImageboardsOnce().catch(error => {
      seedInFlight = null;
      throw error;
    });
  }
  return seedInFlight;
}

export async function listBoards() {
  await seedImageboards();
  const dbResult = await withDb(async db => db.select().from(imageboards));
  if (dbResult) return dbResult;
  seedMemory();
  return memory.boards;
}

async function getBoardBySlug(slug: string) {
  await seedImageboards();
  const dbResult = await withDb(async db => {
    const [board] = await db.select().from(imageboards).where(eq(imageboards.slug, slug)).limit(1);
    return board ?? null;
  });
  if (dbResult !== null) return dbResult;
  seedMemory();
  return memory.boards.find(board => board.slug === slug) ?? null;
}

export async function getCatalog(slug: string, actor?: BoardActor | null, sort: CatalogSort = "hot", flair?: string | null) {
  if (!isImageboardSlug(slug)) return null;
  const board = await getBoardBySlug(slug);
  if (!board) return null;
  const moderator = isModerator(actor);
  const mood = isLittyBoard(slug) ? normalizeLittyFlair(flair) : null;
  const dbResult = await withDb(async db => {
    const threads = sortCatalogThreads(await db.select().from(imageboardThreads)
      .where(moderator ? eq(imageboardThreads.boardId, board.id) : and(eq(imageboardThreads.boardId, board.id), eq(imageboardThreads.hidden, false)))
      .limit(100), sort).filter(thread => !mood || thread.flair === mood);
    const opIds = threads.map(thread => thread.opPostId).filter((id): id is number => Boolean(id));
    const ops = opIds.length ? await db.select().from(imageboardPosts).where(inArray(imageboardPosts.id, opIds)) : [];
    const opById = new Map(ops.map(post => [post.id, post]));
    return {
      board,
      threads: threads.map(thread => {
        const op = thread.opPostId ? opById.get(thread.opPostId) : undefined;
        return {
          ...thread,
          excerpt: op?.content?.slice(0, 180) ?? "",
          thumbnailUrl: op?.mediaUrl ?? null,
          displayName: op?.displayName ?? "Anonymous",
          tripcode: op?.tripcode ?? null,
          authorUserId: op?.authorUserId ?? null,
          isPulseHost: Boolean(op?.isPulseHost),
          authorBadge: op?.authorBadge ?? (op?.isPulseHost ? "AI Host" : null),
        };
      }),
    };
  });
  if (dbResult) return dbResult;
  seedMemory();
  const threads = sortCatalogThreads(
    memory.threads.filter(thread => thread.boardId === board.id && (moderator || !thread.hidden) && (!mood || thread.flair === mood)),
    sort,
  );
  return {
    board,
    threads: threads.map(thread => {
      const op = memory.posts.find(post => post.id === thread.opPostId);
      return {
        ...thread,
        excerpt: op?.content?.slice(0, 180) ?? "",
        thumbnailUrl: op?.mediaUrl ?? null,
        displayName: op?.displayName ?? "Anonymous",
        tripcode: op?.tripcode ?? null,
        authorUserId: op?.authorUserId ?? null,
        isPulseHost: Boolean(op?.isPulseHost),
        authorBadge: op?.authorBadge ?? (op?.isPulseHost ? "AI Host" : null),
      };
    }),
  };
}

function withBacklinks<T extends { id: number; content: string }>(posts: T[]) {
  const backlinks = new Map<number, number[]>();
  for (const post of posts) {
    for (const quoted of extractQuoteIds(post.content)) {
      const list = backlinks.get(quoted) ?? [];
      list.push(post.id);
      backlinks.set(quoted, list);
    }
  }
  return posts.map(post => ({ ...post, backlinks: backlinks.get(post.id) ?? [] }));
}

export async function getThread(threadId: number, actor?: BoardActor | null) {
  await seedImageboards();
  const moderator = isModerator(actor);
  const dbResult = await withDb(async db => {
    const [thread] = await db.select().from(imageboardThreads).where(eq(imageboardThreads.id, threadId)).limit(1);
    if (!thread || (thread.hidden && !moderator)) return null;
    const [board] = await db.select().from(imageboards).where(eq(imageboards.id, thread.boardId)).limit(1);
    const posts = await db.select().from(imageboardPosts)
      .where(moderator ? eq(imageboardPosts.threadId, threadId) : and(eq(imageboardPosts.threadId, threadId), eq(imageboardPosts.hidden, false)))
      .orderBy(imageboardPosts.id);
    const linked = withBacklinks(posts);
    const counts = await reactionCounts(linked.map(post => post.id));
    return {
      board,
      thread,
      posts: linked.map(post => ({ ...post, reactions: counts.get(post.id) ?? { "++": 0, fire: 0, based: 0, charity: 0 } })),
    };
  });
  if (dbResult !== null) return dbResult;
  seedMemory();
  const thread = memory.threads.find(item => item.id === threadId);
  if (!thread || (thread.hidden && !moderator)) return null;
  const board = memory.boards.find(item => item.id === thread.boardId) ?? null;
  const posts = memory.posts.filter(post => post.threadId === threadId && (moderator || !post.hidden));
  const linked = withBacklinks(posts);
  const counts = await reactionCounts(linked.map(post => post.id));
  return {
    board,
    thread,
    posts: linked.map(post => ({ ...post, reactions: counts.get(post.id) ?? { "++": 0, fire: 0, based: 0, charity: 0 } })),
  };
}

async function resolveActorFingerprint(actor: BoardActor | null | undefined): Promise<BoardActor | null> {
  if (!actor?.userId) return actor ?? null;
  if (actor.fingerprint) return actor;
  const dbResult = await withDb(async db => {
    const [identity] = await db.select().from(pgpIdentities).where(eq(pgpIdentities.userId, actor.userId!)).limit(1);
    return identity?.fingerprint ?? null;
  });
  return { ...actor, fingerprint: dbResult };
}

export async function createThread(input: {
  slug: string;
  subject: string;
  content: string;
  mediaUrl?: string | null;
  flair?: string | null;
  actor?: BoardActor | null;
  pulse?: { displayName: string } | null;
}) {
  if (!isImageboardSlug(input.slug)) return { success: false as const, error: "Unknown board." };
  const media = validateBoardMedia(input.mediaUrl);
  if (!media.ok) return { success: false as const, error: media.error };
  const content = contentForBoard(input.slug, input.content, Boolean(media.mediaUrl));
  if (!content.ok) return { success: false as const, error: content.error };
  const subject = input.subject.trim().slice(0, 160) || content.content.slice(0, 80) || "Untitled thread";
  const flair = isLittyBoard(input.slug) ? normalizeLittyFlair(input.flair) : null;
  const actor = await resolveActorFingerprint(input.actor);
  const identity = identityFor(actor, input.pulse);
  await seedImageboards();
  const board = await getBoardBySlug(input.slug);
  if (!board) return { success: false as const, error: "Board unavailable." };

  const dbResult = await withDb(async db => {
    const threadInsert = await db.insert(imageboardThreads).values({
      boardId: board.id,
      subject,
      replyCount: 0,
      imageCount: media.mediaUrl ? 1 : 0,
      flair,
    });
    const threadId = insertId(threadInsert);
    const postInsert = await db.insert(imageboardPosts).values({
      boardId: board.id,
      threadId,
      authorUserId: identity.authorUserId,
      displayName: identity.displayName,
      tripcode: identity.tripcode,
      content: content.content,
      mediaUrl: media.mediaUrl,
      mediaMime: media.mime,
      isPulseHost: identity.isPulseHost,
      authorBadge: identity.authorBadge,
    });
    const postId = insertId(postInsert);
    await db.update(imageboardThreads).set({ opPostId: postId }).where(eq(imageboardThreads.id, threadId));
    await noteBoardEngagement(identity.authorUserId, "boardPost");
    return { success: true as const, threadId, postId };
  });
  if (dbResult) return dbResult;

  seedMemory();
  const threadId = memory.nextThread++;
  const postId = memory.nextPost++;
  const now = new Date();
  memory.threads.push({
    id: threadId,
    boardId: board.id,
    opPostId: postId,
    subject,
    replyCount: 0,
    imageCount: media.mediaUrl ? 1 : 0,
    lastBumpAt: now,
    hidden: false,
    flair,
    createdAt: now,
  });
  memory.posts.push({
    id: postId,
    boardId: board.id,
    threadId,
    authorUserId: identity.authorUserId,
    displayName: identity.displayName,
    tripcode: identity.tripcode,
    content: content.content,
    mediaUrl: media.mediaUrl,
    mediaMime: media.mime,
    sage: false,
    hidden: false,
    reportCount: 0,
    isPulseHost: identity.isPulseHost,
    authorBadge: identity.authorBadge,
    createdAt: now,
  });
  await noteBoardEngagement(identity.authorUserId, "boardPost");
  return { success: true as const, threadId, postId };
}

export async function replyToThread(input: {
  threadId: number;
  content: string;
  mediaUrl?: string | null;
  sage?: boolean;
  actor?: BoardActor | null;
  pulse?: { displayName: string } | null;
}) {
  const media = validateBoardMedia(input.mediaUrl);
  if (!media.ok) return { success: false as const, error: media.error };
  const actor = await resolveActorFingerprint(input.actor);
  const identity = identityFor(actor, input.pulse);
  await seedImageboards();

  const dbResult = await withDb(async db => {
    const [thread] = await db.select().from(imageboardThreads).where(eq(imageboardThreads.id, input.threadId)).limit(1);
    if (!thread || thread.hidden) return { success: false as const, error: "Thread unavailable." };
    const [board] = await db.select().from(imageboards).where(eq(imageboards.id, thread.boardId)).limit(1);
    const content = contentForBoard(board?.slug ?? "", input.content, Boolean(media.mediaUrl));
    if (!content.ok) return { success: false as const, error: content.error };
    const postInsert = await db.insert(imageboardPosts).values({
      boardId: thread.boardId,
      threadId: thread.id,
      authorUserId: identity.authorUserId,
      displayName: identity.displayName,
      tripcode: identity.tripcode,
      content: content.content,
      mediaUrl: media.mediaUrl,
      mediaMime: media.mime,
      sage: Boolean(input.sage),
      isPulseHost: identity.isPulseHost,
      authorBadge: identity.authorBadge,
    });
    const postId = insertId(postInsert);
    await db.update(imageboardThreads).set({
      replyCount: sql`${imageboardThreads.replyCount} + 1`,
      imageCount: media.mediaUrl ? sql`${imageboardThreads.imageCount} + 1` : thread.imageCount,
      lastBumpAt: input.sage ? thread.lastBumpAt : new Date(),
    }).where(eq(imageboardThreads.id, thread.id));
    await noteBoardEngagement(identity.authorUserId, "boardReply");
    try {
      const growth = await import("./growth-store");
      await growth.safeGrowthHook(() => growth.notifyBoardQuotes({
        quotedPostIds: extractQuoteIds(content.content),
        authorUserId: identity.authorUserId,
        threadId: thread.id,
      }));
    } catch {
      // Quote notifications stay best-effort.
    }
    return { success: true as const, postId, threadId: thread.id };
  });
  if (dbResult) return dbResult;

  seedMemory();
  const thread = memory.threads.find(item => item.id === input.threadId);
  if (!thread || thread.hidden) return { success: false as const, error: "Thread unavailable." };
  const board = memory.boards.find(item => item.id === thread.boardId);
  const content = contentForBoard(board?.slug ?? "", input.content, Boolean(media.mediaUrl));
  if (!content.ok) return { success: false as const, error: content.error };
  const postId = memory.nextPost++;
  memory.posts.push({
    id: postId,
    boardId: thread.boardId,
    threadId: thread.id,
    authorUserId: identity.authorUserId,
    displayName: identity.displayName,
    tripcode: identity.tripcode,
    content: content.content,
    mediaUrl: media.mediaUrl,
    mediaMime: media.mime,
    sage: Boolean(input.sage),
    hidden: false,
    reportCount: 0,
    isPulseHost: identity.isPulseHost,
    authorBadge: identity.authorBadge,
    createdAt: new Date(),
  });
  thread.replyCount += 1;
  if (media.mediaUrl) thread.imageCount += 1;
  if (!input.sage) thread.lastBumpAt = new Date();
  await noteBoardEngagement(identity.authorUserId, "boardReply");
  try {
    const growth = await import("./growth-store");
    await growth.safeGrowthHook(() => growth.notifyBoardQuotes({
      quotedPostIds: extractQuoteIds(content.content),
      authorUserId: identity.authorUserId,
      threadId: thread.id,
    }));
  } catch {
    // Quote notifications stay best-effort.
  }
  return { success: true as const, postId, threadId: thread.id };
}

export async function reactToPost(input: { postId: number; reaction: string; actor?: BoardActor | null }) {
  if (!isBoardReaction(input.reaction)) return { success: false as const, error: "Unknown reaction." };
  await seedImageboards();
  const dbResult = await withDb(async db => {
    const [post] = await db.select().from(imageboardPosts).where(eq(imageboardPosts.id, input.postId)).limit(1);
    if (!post || post.hidden) return { success: false as const, error: "Post not found." };
    try {
      await db.insert(imageboardReactions).values({
        postId: post.id,
        userId: input.actor?.userId ?? 0,
        reaction: input.reaction,
      });
    } catch {
      return { success: true as const, alreadyReacted: true, reactions: BOARD_REACTIONS };
    }
    await noteBoardEngagement(input.actor?.userId, "boardReact");
    return { success: true as const, alreadyReacted: false };
  });
  if (dbResult) return dbResult;
  seedMemory();
  const post = memory.posts.find(item => item.id === input.postId);
  if (!post || post.hidden) return { success: false as const, error: "Post not found." };
  const duplicate = memory.reactions.some(row => row.postId === post.id && row.userId === (input.actor?.userId ?? 0) && row.reaction === input.reaction);
  if (duplicate) return { success: true as const, alreadyReacted: true };
  memory.reactions.push({
    id: memory.nextReaction++,
    postId: post.id,
    userId: input.actor?.userId ?? 0,
    reaction: input.reaction,
    createdAt: new Date(),
  });
  await noteBoardEngagement(input.actor?.userId, "boardReact");
  return { success: true as const, alreadyReacted: false };
}

export async function reportPost(input: {
  postId: number;
  reason: string;
  details?: string;
  actor?: BoardActor | null;
}) {
  const reason = input.reason.trim().slice(0, 64) || "other";
  await seedImageboards();
  const dbResult = await withDb(async db => {
    const [post] = await db.select().from(imageboardPosts).where(eq(imageboardPosts.id, input.postId)).limit(1);
    if (!post) return { success: false as const, error: "Post not found." };
    await db.insert(imageboardReports).values({
      postId: post.id,
      reporterUserId: input.actor?.userId ?? null,
      reason,
      details: input.details?.slice(0, 500) ?? null,
    });
    const reportCount = post.reportCount + 1;
    const hidden = reportCount >= IMAGEBOARD_AUTO_HIDE_REPORTS ? true : post.hidden;
    await db.update(imageboardPosts).set({ reportCount, hidden }).where(eq(imageboardPosts.id, post.id));
    if (hidden && post.id) {
      const [thread] = await db.select().from(imageboardThreads).where(eq(imageboardThreads.id, post.threadId)).limit(1);
      if (thread?.opPostId === post.id) {
        await db.update(imageboardThreads).set({ hidden: true }).where(eq(imageboardThreads.id, thread.id));
      }
    }
    await noteBoardReport(post.id, reason, hidden, input.actor?.userId ?? null);
    return { success: true as const, hidden, reportCount };
  });
  if (dbResult) return dbResult;

  seedMemory();
  const post = memory.posts.find(item => item.id === input.postId);
  if (!post) return { success: false as const, error: "Post not found." };
  memory.reports.push({
    id: memory.nextReport++,
    postId: post.id,
    reporterUserId: input.actor?.userId ?? null,
    reason,
    details: input.details?.slice(0, 500) ?? null,
    status: "pending",
    createdAt: new Date(),
  });
  post.reportCount += 1;
  if (post.reportCount >= IMAGEBOARD_AUTO_HIDE_REPORTS) {
    post.hidden = true;
    const thread = memory.threads.find(item => item.id === post.threadId);
    if (thread?.opPostId === post.id) thread.hidden = true;
  }
  await noteBoardReport(post.id, reason, post.hidden, input.actor?.userId ?? null);
  return { success: true as const, hidden: post.hidden, reportCount: post.reportCount };
}

export async function setPostHidden(postId: number, hidden: boolean, actor: BoardActor) {
  if (!isModerator(actor)) return { success: false as const, error: "Moderator access required." };
  const dbResult = await withDb(async db => {
    const [post] = await db.select().from(imageboardPosts).where(eq(imageboardPosts.id, postId)).limit(1);
    if (!post) return { success: false as const, error: "Post not found." };
    await db.update(imageboardPosts).set({ hidden }).where(eq(imageboardPosts.id, postId));
    const [thread] = await db.select().from(imageboardThreads).where(eq(imageboardThreads.id, post.threadId)).limit(1);
    if (thread?.opPostId === post.id) {
      await db.update(imageboardThreads).set({ hidden }).where(eq(imageboardThreads.id, thread.id));
    }
    return { success: true as const, hidden };
  });
  if (dbResult) return dbResult;
  seedMemory();
  const post = memory.posts.find(item => item.id === postId);
  if (!post) return { success: false as const, error: "Post not found." };
  post.hidden = hidden;
  const thread = memory.threads.find(item => item.id === post.threadId);
  if (thread?.opPostId === post.id) thread.hidden = hidden;
  return { success: true as const, hidden };
}

export async function listReports(actor: BoardActor) {
  if (!isModerator(actor)) return [];
  const dbResult = await withDb(async db => db.select().from(imageboardReports).orderBy(desc(imageboardReports.id)).limit(100));
  if (dbResult) return dbResult;
  seedMemory();
  return [...memory.reports].reverse();
}

function presenceIsLive(row: { active: boolean; lastSeenAt: Date }) {
  return row.active && Date.now() - row.lastSeenAt.getTime() <= LITTY_ROTATION_TTL_MS;
}

function summarizePresence(rows: Array<{ visitorKey: string; active: boolean; lastSeenAt: Date }>, visitorKey?: string | null) {
  const live = rows.filter(presenceIsLive);
  return {
    count: live.length,
    joined: Boolean(visitorKey && live.some(row => row.visitorKey === visitorKey)),
  };
}

export async function getLittyRotation(visitorKey?: string | null) {
  const key = isLittyVisitorKey(visitorKey) ? visitorKey : null;
  const dbResult = await withDb(async db => {
    const rows = await db.select().from(littyLoungePresence);
    return summarizePresence(rows, key);
  });
  if (dbResult) return dbResult;
  seedMemory();
  return summarizePresence(memory.presence, key);
}

export async function toggleLittyRotation(visitorKey: string) {
  if (!isLittyVisitorKey(visitorKey)) return { success: false as const, error: "Lounge visitor key is invalid." };
  const now = new Date();
  const dbResult = await withDb(async db => {
    const [existing] = await db.select().from(littyLoungePresence).where(eq(littyLoungePresence.visitorKey, visitorKey)).limit(1);
    const nextActive = !(existing && presenceIsLive(existing));
    await db.insert(littyLoungePresence).values({
      visitorKey,
      active: nextActive,
      lastSeenAt: now,
    }).onDuplicateKeyUpdate({
      set: { active: nextActive, lastSeenAt: now },
    });
    const rows = await db.select().from(littyLoungePresence);
    return { success: true as const, ...summarizePresence(rows, visitorKey) };
  });
  if (dbResult) return dbResult;
  seedMemory();
  const existing = memory.presence.find(row => row.visitorKey === visitorKey);
  const nextActive = !(existing && presenceIsLive(existing));
  if (existing) {
    existing.active = nextActive;
    existing.lastSeenAt = now;
  } else {
    memory.presence.push({ visitorKey, active: nextActive, lastSeenAt: now });
  }
  return { success: true as const, ...summarizePresence(memory.presence, visitorKey) };
}

export async function heartbeatLittyRotation(visitorKey: string) {
  if (!isLittyVisitorKey(visitorKey)) return getLittyRotation(null);
  const now = new Date();
  const dbResult = await withDb(async db => {
    const [existing] = await db.select().from(littyLoungePresence).where(eq(littyLoungePresence.visitorKey, visitorKey)).limit(1);
    if (existing?.active) {
      await db.update(littyLoungePresence).set({ lastSeenAt: now }).where(eq(littyLoungePresence.visitorKey, visitorKey));
    }
    const rows = await db.select().from(littyLoungePresence);
    return summarizePresence(rows, visitorKey);
  });
  if (dbResult) return dbResult;
  seedMemory();
  const existing = memory.presence.find(row => row.visitorKey === visitorKey);
  if (existing?.active) existing.lastSeenAt = now;
  return summarizePresence(memory.presence, visitorKey);
}
