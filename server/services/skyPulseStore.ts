import { desc, eq, sql } from "drizzle-orm";
import { DROPSHIP_CATALOG } from "@shared/dropship-catalog";
import { SKY_SCHOOL_TRACKS } from "@shared/sky-school-catalog";
import { SUPER_SHOP_CATALOG } from "@shared/super-shop-catalog";
import { getDb } from "../db";
import * as dbApi from "../db";
import {
  imageboardPosts,
  imageboardThreads,
  imageboards,
  likes,
  polls,
  posts,
  skyPulseAuditLog,
  skyPulseSettings,
  skyPulseTopicLog,
  users,
} from "../../drizzle/schema";
import { skyPulseDelayedJobs, skyPulsePersonaMemory } from "../../drizzle/schema-extended";
import {
  canReplyToUser,
  isSimilarPost,
  reactionDelayMs,
  replyDelayMs,
} from "@shared/living-feed";
import { CHARITY_BOT_HASHTAG, CHARITY_BOT_PERSONA_ID } from "@shared/charity-bot";
import * as boards from "../imageboards-store";
import {
  ALL_PULSE_SURFACES,
  COMMUNITY_BOT_BADGE,
  SKY_PULSE_PERSONAS,
  defaultLiveContext,
  generatePulseDraft,
  isLittySurface,
  personaById,
  personaFitsSurface,
  pickEnabledPersona,
  topicKeyFrom,
  type LivePulseContext,
  type PulseDraft,
  type PulseSurface,
} from "./skyPulseEngine";

export type SkyPulseCadence = "chill" | "normal" | "lively";

export type SkyPulseRuntime = {
  enabled: boolean;
  enabledOverride: boolean | null;
  cadence: SkyPulseCadence;
  boardsThreads: boolean;
  boardsReplies: boolean;
  socialPosts: boolean;
  socialReplies: boolean;
  reactions: boolean;
  reels: boolean;
  litty: boolean;
  personasEnabled: Record<string, boolean>;
};

export type SkyPulseAuditRow = {
  id: number;
  personaId: string;
  surface: string;
  topicKey: string;
  subject: string | null;
  content: string;
  source: string;
  boardSlug: string | null;
  threadId: number | null;
  postId: number | null;
  socialPostId: number | null;
  actorUserId: number | null;
  createdAt: Date;
};

const DEFAULT_PERSONAS = Object.fromEntries(SKY_PULSE_PERSONAS.map(persona => [persona.id, true]));

const memory = {
  settings: new Map<string, string>(),
  audit: [] as SkyPulseAuditRow[],
  topics: [] as Array<{ topicKey: string; createdAt: Date }>,
  nextAudit: 1,
  socialPosts: [] as Array<{ id: number; authorId: number; content: string; isPulseHost: boolean; authorBadge: string; createdAt: Date }>,
  socialComments: [] as Array<{ id: number; postId: number; authorId: number; content: string; createdAt: Date }>,
  socialLikes: [] as Array<{ userId: number; postId: number }>,
  nextSocial: 1,
  nextComment: 1,
  personaMemory: [] as Array<{ personaId: string; topicKey: string; content: string; createdAt: Date }>,
  delayedJobs: [] as Array<{
    id: number;
    kind: string;
    personaId: string;
    targetUserId: number | null;
    targetPostId: number | null;
    payloadJson: string;
    runAt: Date;
    status: string;
    createdAt: Date;
  }>,
  nextJob: 1,
  presence: null as null | { personaId: string; displayName: string; until: number },
  userReplies: [] as Array<{ userId: number; at: Date }>,
};

function envAutopostEnabled(): boolean {
  return process.env.ENABLE_SKYPULSE_AUTOPOST === "true";
}

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (value == null) return fallback;
  return value === "true";
}

function parsePersonas(raw: string | undefined): Record<string, boolean> {
  if (!raw) return { ...DEFAULT_PERSONAS };
  try {
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return { ...DEFAULT_PERSONAS, ...parsed };
  } catch {
    return { ...DEFAULT_PERSONAS };
  }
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

async function readSettingMap(): Promise<Map<string, string>> {
  const dbResult = await withDb(async db => {
    const rows = await db.select().from(skyPulseSettings);
    return new Map(rows.map(row => [row.settingKey, row.settingValue]));
  });
  return dbResult ?? memory.settings;
}

export async function getSkyPulseRuntime(): Promise<SkyPulseRuntime> {
  const map = await readSettingMap();
  const overrideRaw = map.get("enabled");
  const enabledOverride = overrideRaw == null ? null : overrideRaw === "true";
  const cadenceRaw = map.get("cadence");
  const cadence: SkyPulseCadence = cadenceRaw === "chill" || cadenceRaw === "lively" ? cadenceRaw : "normal";
  return {
    enabled: enabledOverride ?? envAutopostEnabled(),
    enabledOverride,
    cadence,
    boardsThreads: parseBool(map.get("boardsThreads"), true),
    boardsReplies: parseBool(map.get("boardsReplies"), true),
    socialPosts: parseBool(map.get("socialPosts"), true),
    socialReplies: parseBool(map.get("socialReplies"), true),
    reactions: parseBool(map.get("reactions"), true),
    reels: parseBool(map.get("reels"), true),
    litty: parseBool(map.get("litty"), true),
    personasEnabled: parsePersonas(map.get("personasEnabled")),
  };
}

export async function updateSkyPulseRuntime(
  patch: Partial<{
    enabled: boolean;
    cadence: SkyPulseCadence;
    boardsThreads: boolean;
    boardsReplies: boolean;
    socialPosts: boolean;
    socialReplies: boolean;
    reactions: boolean;
    reels: boolean;
    litty: boolean;
    personasEnabled: Record<string, boolean>;
  }>,
  actorUserId: number,
): Promise<SkyPulseRuntime> {
  const current = await getSkyPulseRuntime();
  const nextPersonas = { ...current.personasEnabled, ...(patch.personasEnabled ?? {}) };
  const entries: Array<[string, string]> = [];
  if (patch.enabled !== undefined) entries.push(["enabled", String(patch.enabled)]);
  if (patch.cadence !== undefined) entries.push(["cadence", patch.cadence]);
  if (patch.boardsThreads !== undefined) entries.push(["boardsThreads", String(patch.boardsThreads)]);
  if (patch.boardsReplies !== undefined) entries.push(["boardsReplies", String(patch.boardsReplies)]);
  if (patch.socialPosts !== undefined) entries.push(["socialPosts", String(patch.socialPosts)]);
  if (patch.socialReplies !== undefined) entries.push(["socialReplies", String(patch.socialReplies)]);
  if (patch.reactions !== undefined) entries.push(["reactions", String(patch.reactions)]);
  if (patch.reels !== undefined) entries.push(["reels", String(patch.reels)]);
  if (patch.litty !== undefined) entries.push(["litty", String(patch.litty)]);
  if (patch.personasEnabled !== undefined) entries.push(["personasEnabled", JSON.stringify(nextPersonas)]);

  await withDb(async db => {
    for (const [settingKey, settingValue] of entries) {
      await db.insert(skyPulseSettings).values({
        settingKey,
        settingValue,
        updatedBy: actorUserId,
      }).onDuplicateKeyUpdate({ set: { settingValue, updatedBy: actorUserId } });
    }
    return true;
  });
  for (const [key, value] of entries) memory.settings.set(key, value);
  return getSkyPulseRuntime();
}

export async function listRecentTopics(limit = 40): Promise<string[]> {
  const dbResult = await withDb(async db => {
    const rows = await db.select().from(skyPulseTopicLog).orderBy(desc(skyPulseTopicLog.createdAt)).limit(limit);
    return rows.map(row => row.topicKey);
  });
  if (dbResult) return dbResult;
  return memory.topics.slice(-limit).reverse().map(row => row.topicKey);
}

export async function listRecentContents(limit = 40): Promise<string[]> {
  const rows = await listSkyPulseAudit(limit);
  return rows.map(row => row.content);
}

async function rememberTopic(topicKey: string) {
  const key = topicKeyFrom(topicKey);
  await withDb(async db => {
    await db.insert(skyPulseTopicLog).values({ topicKey: key });
    return true;
  });
  memory.topics.push({ topicKey: key, createdAt: new Date() });
}

export async function listSkyPulseAudit(limit = 30): Promise<SkyPulseAuditRow[]> {
  const dbResult = await withDb(async db => {
    const rows = await db.select().from(skyPulseAuditLog).orderBy(desc(skyPulseAuditLog.createdAt)).limit(limit);
    return rows.map(row => ({
      id: row.id,
      personaId: row.personaId,
      surface: row.surface,
      topicKey: row.topicKey,
      subject: row.subject,
      content: row.content,
      source: row.source,
      boardSlug: row.boardSlug,
      threadId: row.threadId,
      postId: row.postId,
      socialPostId: row.socialPostId,
      actorUserId: row.actorUserId,
      createdAt: row.createdAt,
    }));
  });
  if (dbResult) return dbResult;
  return [...memory.audit].reverse().slice(0, limit);
}

export async function listPulseTimestamps(): Promise<Date[]> {
  const rows = await listSkyPulseAudit(200);
  return rows.map(row => row.createdAt);
}

async function writeAudit(row: Omit<SkyPulseAuditRow, "id" | "createdAt">) {
  const createdAt = new Date();
  const dbResult = await withDb(async db => {
    const inserted = await db.insert(skyPulseAuditLog).values({
      personaId: row.personaId,
      surface: row.surface,
      topicKey: row.topicKey,
      subject: row.subject,
      content: row.content,
      source: row.source,
      boardSlug: row.boardSlug,
      threadId: row.threadId,
      postId: row.postId,
      socialPostId: row.socialPostId,
      actorUserId: row.actorUserId,
    });
    const id = Number((inserted as any)?.[0]?.insertId ?? (inserted as any)?.insertId ?? 0);
    return { ...row, id, createdAt };
  });
  if (dbResult) {
    memory.audit.push(dbResult);
    return dbResult;
  }
  const stored = { ...row, id: memory.nextAudit++, createdAt };
  memory.audit.push(stored);
  return stored;
}

export async function loadLivePulseContext(): Promise<LivePulseContext> {
  const fallback = defaultLiveContext();
  const dbResult = await withDb(async db => {
    const boardRows = await db.select().from(imageboards);
    const topics: LivePulseContext["boardTopics"] = [];
    for (const board of boardRows) {
      const threads = await db.select().from(imageboardThreads)
        .where(eq(imageboardThreads.boardId, board.id))
        .orderBy(desc(imageboardThreads.lastBumpAt))
        .limit(4);
      for (const thread of threads) {
        if (thread.hidden) continue;
        const [op] = thread.opPostId
          ? await db.select().from(imageboardPosts).where(eq(imageboardPosts.id, thread.opPostId)).limit(1)
          : [];
        topics.push({
          slug: board.slug,
          threadId: thread.id,
          subject: thread.subject,
          excerpt: op?.content?.slice(0, 140) ?? "",
          opPostId: thread.opPostId,
        });
      }
    }
    const feed = await db.select().from(posts).orderBy(desc(posts.createdAt)).limit(12);
    return {
      shopDrops: SUPER_SHOP_CATALOG.slice(0, 6).map(item => item.title),
      dropshipItems: DROPSHIP_CATALOG.slice(0, 6).map(item => item.title),
      schoolCourses: SKY_SCHOOL_TRACKS.map(track => track.title),
      wagerNotes: fallback.wagerNotes,
      boardTopics: topics.length ? topics : fallback.boardTopics,
      socialPosts: feed.map(post => ({
        id: post.id,
        authorId: post.authorId,
        excerpt: (post.content ?? "").slice(0, 140),
        isPulseHost: Boolean(post.isPulseHost),
      })),
      reelIds: fallback.reelIds,
      liveHooks: await loadLiveHooks(),
      communityPolls: await loadOpenPollTitles(),
    } satisfies LivePulseContext;
  });

  const reels = await loadReelTargets();
  if (dbResult) return { ...dbResult, reelIds: reels.length ? reels : dbResult.reelIds };

  await boards.seedImageboards();
  const listed = await boards.listBoards();
  const topics: LivePulseContext["boardTopics"] = [];
  for (const board of listed) {
    const catalog = await boards.getCatalog(board.slug, null, "new");
    for (const thread of catalog?.threads.slice(0, 3) ?? []) {
      topics.push({
        slug: board.slug,
        threadId: thread.id,
        subject: thread.subject,
        excerpt: thread.excerpt,
        opPostId: thread.opPostId,
      });
    }
  }
  return {
    ...fallback,
    boardTopics: topics.length ? topics : fallback.boardTopics,
    socialPosts: memory.socialPosts.map(post => ({
      id: post.id,
      authorId: post.authorId,
      excerpt: post.content.slice(0, 140),
      isPulseHost: post.isPulseHost,
    })),
    reelIds: reels,
    liveHooks: await loadLiveHooks(),
    communityPolls: await loadOpenPollTitles(),
  };
}

async function loadLiveHooks(): Promise<string[]> {
  const hooks: string[] = [];
  try {
    const home = await import("../home-pulse");
    const pulse = await home.getHomePulse();
    for (const win of pulse.recentWins.slice(0, 3)) {
      hooks.push(`big play: ${win.label} ${win.detail}`.slice(0, 120));
    }
    if (pulse.charityPot.impactPoints > 0) {
      hooks.push(`charity pot sits at ${pulse.charityPot.impactPoints} impact points`);
    }
  } catch {
    // Live hooks stay optional.
  }
  try {
    const shop = SUPER_SHOP_CATALOG.slice(0, 2).map(item => item.title);
    if (shop.length) hooks.push(`shop drop: ${shop.join(", ")}`);
  } catch {
    // Catalog is static.
  }
  try {
    const school = SKY_SCHOOL_TRACKS.slice(0, 2).map(track => track.title);
    if (school.length) hooks.push(`sky school: ${school.join(", ")}`);
  } catch {
    // School catalog is static.
  }
  try {
    const meme = await import("../meme-coin-prices");
    const ticker = await meme.getMemeTicker();
    for (const quote of ticker.quotes) {
      if (quote.symbol !== "DOGE" && quote.symbol !== "TRUMP") continue;
      if (quote.change24h == null) continue;
      const signed = `${quote.change24h >= 0 ? "+" : ""}${quote.change24h.toFixed(1)}%`;
      hooks.push(`${quote.symbol} moved ${signed} on the public ticker. no investment take.`);
    }
  } catch {
    // Meme-coin ticker is optional.
  }
  try {
    const charity = await import("../charity-bot-store");
    const live = await charity.getCharityBotLive();
    if (live.phase !== "idle") hooks.push(`lucky the charity bot is ${live.phase} a demo-chip hand`);
    if (live.totalRaisedPoints > 0) hooks.push(`charity bot tally ${live.totalRaisedPoints} impact points`);
  } catch {
    // Charity bot may still be booting.
  }
  try {
    const fullCircle = await import("../charity-full-circle-store");
    const meter = await fullCircle.getCommunityMeter();
    if (meter.goalHit) hooks.push("community charity goal just unlocked a modeled tier");
    hooks.push(`community pot ${meter.pot.pot} impact points`);
  } catch {
    // Sprint 98 meter is optional if the module shape changes.
  }
  return hooks.slice(0, 8);
}

async function loadOpenPollTitles(): Promise<string[]> {
  try {
    const votes = await import("../community-vote-store");
    return votes.listOpenPollTitles();
  } catch {
    return [];
  }
}

async function loadReelTargets(): Promise<LivePulseContext["reelIds"]> {
  try {
    const reels = await import("../sprint79-store");
    const listed = await reels.listSkyReels();
    return listed.reels.slice(0, 8).map(reel => ({ id: reel.id, caption: reel.caption }));
  } catch {
    return [];
  }
}

export async function ensurePersonaUser(personaId: string): Promise<number | null> {
  const persona = personaById(personaId);
  if (!persona) return null;
  const openId = `skypulse:${persona.id}`;
  const bio = "Community bot. Not a real person. Posts are labeled community bot.";
  const dbResult = await withDb(async db => {
    const [existing] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
    if (existing) {
      if (existing.bio !== bio) {
        await db.update(users).set({ bio, displayName: persona.displayName, name: persona.displayName }).where(eq(users.id, existing.id));
      }
      return existing.id;
    }
    await db.insert(users).values({
      openId,
      name: persona.displayName,
      displayName: persona.displayName,
      username: persona.handle,
      loginMethod: "skypulse-host",
      bio,
      role: "user",
    });
    const [created] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
    return created?.id ?? null;
  });
  return dbResult;
}

function enabledSurfaces(runtime: SkyPulseRuntime): PulseSurface[] {
  const surfaces: PulseSurface[] = [];
  if (runtime.boardsThreads) {
    surfaces.push("boards-thread", "gaming", "arcade", "school", "charity", "karma", "squads");
  }
  if (runtime.boardsReplies) surfaces.push("boards-reply");
  if (runtime.socialPosts) surfaces.push("social");
  if (runtime.socialReplies) surfaces.push("social-comment");
  if (runtime.reactions) surfaces.push("social-react", "board-react");
  if (runtime.reels) surfaces.push("reel-comment");
  if (runtime.litty) surfaces.push("litty-thread", "litty-reply");
  return surfaces;
}

export function pickSurface(runtime: SkyPulseRuntime, requested?: PulseSurface | "mix", rng: () => number = Math.random): PulseSurface | null {
  const surfaces = enabledSurfaces(runtime);
  if (surfaces.length === 0) return null;
  if (requested && requested !== "mix") {
    return surfaces.includes(requested) ? requested : surfaces[0] ?? null;
  }
  return surfaces[Math.floor(rng() * surfaces.length)] ?? surfaces[0] ?? null;
}

function boardSurfaceKind(surface: PulseSurface): "thread" | "reply" | "react" | null {
  if (surface === "boards-reply" || surface === "litty-reply") return "reply";
  if (surface === "board-react") return "react";
  if (
    surface === "boards-thread"
    || surface === "litty-thread"
    || surface === "gaming"
    || surface === "arcade"
    || surface === "school"
    || surface === "charity"
    || surface === "karma"
    || surface === "squads"
  ) return "thread";
  return null;
}

async function rememberPersonaPost(personaId: string, topicKey: string, content: string) {
  memory.personaMemory.push({ personaId, topicKey, content, createdAt: new Date() });
  await withDb(async db => {
    await db.insert(skyPulsePersonaMemory).values({ personaId, topicKey, content });
    return true;
  });
}

export async function listPersonaMemory(personaId: string, limit = 16): Promise<string[]> {
  const dbResult = await withDb(async db => {
    const rows = await db.select().from(skyPulsePersonaMemory)
      .where(eq(skyPulsePersonaMemory.personaId, personaId))
      .orderBy(desc(skyPulsePersonaMemory.createdAt))
      .limit(limit);
    return rows.map(row => row.content);
  });
  if (dbResult) return dbResult;
  return memory.personaMemory.filter(row => row.personaId === personaId).slice(-limit).reverse().map(row => row.content);
}

export function getPulsePresence() {
  if (!memory.presence || memory.presence.until < Date.now()) return null;
  return memory.presence;
}

export function setPulsePresence(personaId: string, displayName: string, ms = 18_000) {
  memory.presence = { personaId, displayName, until: Date.now() + ms };
}

async function enqueueDelayedJob(input: {
  kind: string;
  personaId: string;
  targetUserId?: number | null;
  targetPostId?: number | null;
  payload: Record<string, unknown>;
  delayMs: number;
}) {
  const runAt = new Date(Date.now() + input.delayMs);
  const row = {
    id: memory.nextJob++,
    kind: input.kind,
    personaId: input.personaId,
    targetUserId: input.targetUserId ?? null,
    targetPostId: input.targetPostId ?? null,
    payloadJson: JSON.stringify(input.payload),
    runAt,
    status: "queued",
    createdAt: new Date(),
  };
  memory.delayedJobs.push(row);
  await withDb(async db => {
    await db.insert(skyPulseDelayedJobs).values({
      kind: row.kind,
      personaId: row.personaId,
      targetUserId: row.targetUserId,
      targetPostId: row.targetPostId,
      payloadJson: row.payloadJson,
      runAt,
      status: "queued",
    });
    return true;
  });
}

async function publishSocialPost(draft: PulseDraft, actorUserId: number | null) {
  const persona = personaById(draft.personaId);
  if (!persona) return { success: false as const, error: "Unknown persona." };
  const authorId = await ensurePersonaUser(persona.id);
  const postType = draft.postType ?? (draft.mediaUrl ? "image" : draft.pollOptions?.length ? "poll" : "text");
  const hashtags = draft.personaId === CHARITY_BOT_PERSONA_ID ? [CHARITY_BOT_HASHTAG] : undefined;
  const dbResult = authorId
    ? await withDb(async db => {
      const inserted = await db.insert(posts).values({
        authorId,
        type: postType,
        content: draft.content,
        mediaUrl: draft.mediaUrl ?? null,
        hashtags: hashtags ?? null,
        visibility: "public",
        isPulseHost: true,
        authorBadge: COMMUNITY_BOT_BADGE,
      });
      const socialPostId = Number((inserted as any)?.[0]?.insertId ?? (inserted as any)?.insertId ?? 0);
      if (postType === "poll" && draft.pollOptions?.length) {
        await db.insert(polls).values({
          postId: socialPostId,
          question: draft.content.slice(0, 180),
          options: draft.pollOptions,
        });
      }
      await db.update(users).set({ postCount: sql`${users.postCount} + 1` }).where(eq(users.id, authorId));
      return socialPostId;
    })
    : null;
  const socialPostId = dbResult ?? memory.nextSocial++;
  if (!dbResult) {
    memory.socialPosts.push({
      id: socialPostId,
      authorId: authorId ?? 0,
      content: draft.content,
      isPulseHost: true,
      authorBadge: COMMUNITY_BOT_BADGE,
      createdAt: new Date(),
    });
  }
  const audit = await writeAudit({
    personaId: draft.personaId,
    surface: draft.surface,
    topicKey: draft.topicKey,
    subject: draft.subject || null,
    content: draft.content,
    source: draft.source,
    boardSlug: null,
    threadId: null,
    postId: null,
    socialPostId,
    actorUserId,
  });
  await rememberTopic(draft.topicKey);
  await rememberPersonaPost(draft.personaId, draft.topicKey, draft.content);
  await scheduleAfterPost({ personaId: draft.personaId, socialPostId, authorId: authorId ?? 0 });
  return { success: true as const, audit, socialPostId };
}

async function scheduleAfterPost(input: { personaId: string; socialPostId: number; authorId: number }) {
  const others = SKY_PULSE_PERSONAS.filter(persona => persona.id !== input.personaId && !persona.age21);
  const replier = others[Math.floor(Math.random() * others.length)];
  if (replier) {
    await enqueueDelayedJob({
      kind: "social-comment",
      personaId: replier.id,
      targetUserId: input.authorId || null,
      targetPostId: input.socialPostId,
      payload: { surface: "social-comment", targetSocialPostId: input.socialPostId },
      delayMs: replyDelayMs(),
    });
  }
  const reactors = others.slice(0, 3);
  for (const persona of reactors) {
    await enqueueDelayedJob({
      kind: "social-react",
      personaId: persona.id,
      targetPostId: input.socialPostId,
      payload: { surface: "social-react", targetSocialPostId: input.socialPostId },
      delayMs: reactionDelayMs(),
    });
  }
}

async function publishDraft(draft: PulseDraft, actorUserId: number | null) {
  const persona = personaById(draft.personaId);
  if (!persona) return { success: false as const, error: "Unknown persona." };

  if (draft.surface === "social" || draft.surface === "squads" && !draft.boardSlug) {
    return publishSocialPost({ ...draft, surface: draft.surface === "squads" ? "squads" : "social" }, actorUserId);
  }

  if (draft.surface === "social-comment") {
    const context = await loadLivePulseContext();
    const targetId = draft.targetSocialPostId ?? context.socialPosts[0]?.id ?? memory.socialPosts[0]?.id ?? null;
    if (!targetId) return publishSocialPost({ ...draft, surface: "social" }, actorUserId);
    const targetAuthor = context.socialPosts.find(post => post.id === targetId)?.authorId ?? null;
    if (targetAuthor) {
      const recent = memory.userReplies.filter(row => row.userId === targetAuthor).map(row => row.at);
      if (!canReplyToUser({ recentReplyAts: recent })) {
        return { success: false as const, error: "Skip reply to avoid crowding one person." };
      }
      memory.userReplies.push({ userId: targetAuthor, at: new Date() });
    }
    const authorId = await ensurePersonaUser(persona.id);
    if (authorId) {
      await dbApi.addComment({ postId: targetId, authorId, content: draft.content }).catch(() => null);
    }
    const commentId = memory.nextComment++;
    memory.socialComments.push({
      id: commentId,
      postId: targetId,
      authorId: authorId ?? 0,
      content: draft.content,
      createdAt: new Date(),
    });
    const audit = await writeAudit({
      personaId: draft.personaId,
      surface: draft.surface,
      topicKey: draft.topicKey,
      subject: draft.subject || null,
      content: draft.content,
      source: draft.source,
      boardSlug: null,
      threadId: null,
      postId: commentId,
      socialPostId: targetId,
      actorUserId,
    });
    await rememberTopic(draft.topicKey);
    return { success: true as const, audit, socialPostId: targetId, postId: commentId };
  }

  if (draft.surface === "social-react") {
    const context = await loadLivePulseContext();
    const targetId = draft.targetSocialPostId ?? context.socialPosts[0]?.id ?? memory.socialPosts[0]?.id ?? null;
    if (!targetId) return publishSocialPost({ ...draft, surface: "social", content: draft.content === "like" ? "quiet like from the feed. still here." : draft.content }, actorUserId);
    const authorId = await ensurePersonaUser(persona.id);
    if (authorId) {
      const already = await withDb(async db => {
        const rows = await db.select().from(likes).where(eq(likes.postId, targetId));
        return rows.some(row => row.userId === authorId);
      });
      if (!already) await dbApi.likePost(authorId, targetId).catch(() => false);
    }
    if (authorId && !memory.socialLikes.some(row => row.userId === authorId && row.postId === targetId)) {
      memory.socialLikes.push({ userId: authorId, postId: targetId });
    }
    const audit = await writeAudit({
      personaId: draft.personaId,
      surface: draft.surface,
      topicKey: draft.topicKey,
      subject: draft.subject || null,
      content: draft.reaction || "like",
      source: draft.source,
      boardSlug: null,
      threadId: null,
      postId: null,
      socialPostId: targetId,
      actorUserId,
    });
    await rememberTopic(draft.topicKey);
    return { success: true as const, audit, socialPostId: targetId };
  }

  if (draft.surface === "reel-comment") {
    const reels = await import("../sprint79-store");
    await reels.ensureSprint79Seed();
    const listed = await reels.listSkyReels();
    const reelId = draft.targetReelId ?? listed.reels[0]?.id ?? null;
    if (!reelId) return publishSocialPost({ ...draft, surface: "social" }, actorUserId);
    const authorId = await ensurePersonaUser(persona.id);
    const commented = await reels.addReelComment({
      reelId,
      userId: authorId ?? 0,
      displayName: `${persona.displayName} · ${COMMUNITY_BOT_BADGE}`,
      body: draft.content,
    });
    if (!commented.success) return { success: false as const, error: commented.message };
    const audit = await writeAudit({
      personaId: draft.personaId,
      surface: draft.surface,
      topicKey: draft.topicKey,
      subject: draft.subject || null,
      content: draft.content,
      source: draft.source,
      boardSlug: null,
      threadId: null,
      postId: commented.comment.id,
      socialPostId: null,
      actorUserId,
    });
    await rememberTopic(draft.topicKey);
    return { success: true as const, audit, postId: commented.comment.id };
  }

  const slug = isLittySurface(draft.surface)
    ? "litty"
    : draft.boardSlug || persona.boards[0] || "general";
  if (slug === "litty" && !persona.age21) {
    return { success: false as const, error: "Litty Lounge is 21+ only." };
  }

  const kind = boardSurfaceKind(draft.surface);
  if (kind === "thread") {
    if (draft.surface === "squads" || draft.surface === "school" || draft.surface === "arcade") {
      await publishSocialPost({ ...draft, surface: draft.surface }, actorUserId).catch(() => null);
    }
    const created = await boards.createThread({
      slug,
      subject: draft.subject || draft.content.slice(0, 80),
      content: draft.content,
      actor: { userId: null, username: persona.displayName },
      pulse: { displayName: persona.displayName },
    });
    if (!created.success) return created;
    if (draft.surface === "karma") {
      const authorId = await ensurePersonaUser(persona.id);
      if (authorId) {
        try {
          const karma = await import("../good-karma-store");
          const deeds = await karma.listGoodDeeds();
          const open = deeds.find(deed => deed.status === "open") ?? deeds[0];
          if (open) await karma.upvoteGoodDeed(authorId, open.id);
        } catch {
          // Karma upvote stays best-effort and never moves money.
        }
      }
    }
    const audit = await writeAudit({
      personaId: draft.personaId,
      surface: draft.surface,
      topicKey: draft.topicKey,
      subject: draft.subject || null,
      content: draft.content,
      source: draft.source,
      boardSlug: slug,
      threadId: created.threadId,
      postId: created.postId,
      socialPostId: null,
      actorUserId,
    });
    await rememberTopic(draft.topicKey);
    return { success: true as const, audit, threadId: created.threadId, postId: created.postId };
  }

  const context = await loadLivePulseContext();
  const threadId = draft.threadId
    || context.boardTopics.find(topic => topic.slug === slug)?.threadId
    || context.boardTopics.find(topic => (slug === "litty" ? topic.slug === "litty" : topic.slug !== "litty"))?.threadId
    || context.boardTopics[0]?.threadId;
  if (!threadId) return { success: false as const, error: "No live thread to reply to." };

  if (kind === "react") {
    const thread = await boards.getThread(threadId, null);
    const postId = draft.quotePostId || thread?.posts[0]?.id;
    if (!postId) return { success: false as const, error: "No live post to react to." };
    const authorId = await ensurePersonaUser(persona.id);
    const reacted = await boards.reactToPost({
      postId,
      reaction: draft.reaction || "++",
      actor: { userId: authorId, username: persona.displayName },
    });
    if (!reacted.success) return reacted;
    const audit = await writeAudit({
      personaId: draft.personaId,
      surface: draft.surface,
      topicKey: draft.topicKey,
      subject: draft.subject || null,
      content: draft.reaction || "++",
      source: draft.source,
      boardSlug: slug,
      threadId,
      postId,
      socialPostId: null,
      actorUserId,
    });
    await rememberTopic(draft.topicKey);
    return { success: true as const, audit, threadId, postId };
  }

  const replied = await boards.replyToThread({
    threadId,
    content: draft.content,
    actor: { userId: null, username: persona.displayName },
    pulse: { displayName: persona.displayName },
  });
  if (!replied.success) return replied;
  const audit = await writeAudit({
    personaId: draft.personaId,
    surface: draft.surface,
    topicKey: draft.topicKey,
    subject: draft.subject || null,
    content: draft.content,
    source: draft.source,
    boardSlug: slug,
    threadId,
    postId: replied.postId,
    socialPostId: null,
    actorUserId,
  });
  await rememberTopic(draft.topicKey);
  return { success: true as const, audit, threadId, postId: replied.postId };
}

export async function generateAndPublishPulse(input: {
  surface?: PulseSurface | "mix";
  actorUserId?: number | null;
  fetchImpl?: typeof fetch;
  rng?: () => number;
  personaId?: string;
}) {
  const runtime = await getSkyPulseRuntime();
  const enabledIds = SKY_PULSE_PERSONAS.filter(persona => runtime.personasEnabled[persona.id] !== false).map(persona => persona.id);
  const surface = pickSurface(runtime, input.surface ?? "mix", input.rng);
  if (!surface) return { success: false as const, error: "All SkyPulse surfaces are disabled." };
  const persona = input.personaId
    ? personaById(input.personaId) ?? pickEnabledPersona(enabledIds, input.rng, surface)
    : pickEnabledPersona(enabledIds, input.rng, surface);
  if (!persona || runtime.personasEnabled[persona.id] === false) {
    return { success: false as const, error: "No enabled SkyPulse persona." };
  }
  if (!personaFitsSurface(persona, surface)) {
    return { success: false as const, error: "Persona cannot post on that surface." };
  }
  const recentTopics = await listRecentTopics(40);
  const recentContents = [...await listRecentContents(40), ...await listPersonaMemory(persona.id, 16)];
  const context = await loadLivePulseContext();
  setPulsePresence(persona.id, persona.displayName);
  const draft = await generatePulseDraft({
    persona,
    surface,
    recentTopics,
    recentContents,
    context,
    fetchImpl: input.fetchImpl,
    rng: input.rng,
  });
  if (!draft) return { success: false as const, error: "SkyPulse could not find a fresh topic." };
  if (isSimilarPost(draft.content, recentContents)) {
    return { success: false as const, error: "SkyPulse skipped a near-duplicate post." };
  }
  maybeAttachMediaOrPoll(draft, input.rng ?? Math.random);
  return publishDraft(draft, input.actorUserId ?? null);
}

function maybeAttachMediaOrPoll(draft: PulseDraft, rng: () => number) {
  if (draft.surface !== "social" && draft.surface !== "squads") return;
  const roll = rng();
  if (roll < 0.08) {
    draft.postType = "image";
    draft.mediaUrl = "/media/photo-placeholder.svg";
  } else if (roll < 0.14) {
    draft.postType = "poll";
    draft.pollOptions = ["yeah, same", "nah, other way", "need more context"];
  }
}

export async function processDuePulseJobs(now = Date.now()): Promise<number> {
  const dueMemory = memory.delayedJobs.filter(job => job.status === "queued" && job.runAt.getTime() <= now);
  const dbDue = await withDb(async db => {
    const rows = await db.select().from(skyPulseDelayedJobs).where(eq(skyPulseDelayedJobs.status, "queued"));
    return rows.filter(row => row.runAt.getTime() <= now);
  });
  const jobs = [
    ...dueMemory,
    ...(dbDue ?? []).map(row => ({
      id: row.id,
      kind: row.kind,
      personaId: row.personaId,
      targetUserId: row.targetUserId,
      targetPostId: row.targetPostId,
      payloadJson: row.payloadJson,
      runAt: row.runAt,
      status: row.status,
      createdAt: row.createdAt,
    })),
  ];
  let ran = 0;
  const seen = new Set<string>();
  for (const job of jobs) {
    const key = `${job.kind}:${job.personaId}:${job.targetPostId}:${job.runAt.toISOString()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    job.status = "done";
    await withDb(async db => {
      await db.update(skyPulseDelayedJobs).set({ status: "done" }).where(eq(skyPulseDelayedJobs.id, job.id));
      return true;
    });
    const runtime = await getSkyPulseRuntime();
    if (!runtime.enabled) continue;
    const payload = JSON.parse(job.payloadJson || "{}") as { surface?: PulseSurface; targetSocialPostId?: number };
    await generateAndPublishPulse({
      surface: payload.surface ?? (job.kind as PulseSurface),
      personaId: job.personaId,
    }).catch(() => null);
    ran += 1;
    if (ran >= 3) break;
  }
  return ran;
}

export async function publishMemeCoinReaction(input: {
  coin: string;
  change24h: number;
  priceUsd: number;
}) {
  const runtime = await getSkyPulseRuntime();
  if (!runtime.enabled || !runtime.socialPosts) {
    return { success: false as const, error: "SkyPulse autopost is idle." };
  }
  const direction = input.change24h >= 0 ? "up" : "down";
  const topicKey = `meme-move:${input.coin.toLowerCase()}:${direction}:${new Date().toISOString().slice(0, 13)}`;
  const recent = await listRecentTopics(40);
  if (recent.includes(topicKey)) {
    return { success: false as const, error: "That meme-coin move was already posted." };
  }
  const persona = personaById("late-night-dev") ?? SKY_PULSE_PERSONAS[0];
  if (!persona) return { success: false as const, error: "No SkyPulse persona." };
  const signed = `${input.change24h >= 0 ? "+" : ""}${input.change24h.toFixed(1)}%`;
  const content = `${input.coin} moved ${signed} over 24h on public market data (about $${input.priceUsd.toFixed(4)}). Community bot note only. Volatile meme coins are not investments and this is not a buy or sell signal.`;
  return publishSocialPost({
    personaId: persona.id,
    surface: "social",
    boardSlug: null,
    subject: `${input.coin} move`,
    content,
    topicKey,
    source: "fallback",
    quotePostId: null,
    threadId: null,
    targetSocialPostId: null,
    targetReelId: null,
    reaction: null,
  }, null);
}

export async function generateAndPublishBurst(input: {
  count?: number;
  actorUserId?: number | null;
  fetchImpl?: typeof fetch;
  rng?: () => number;
}) {
  const count = Math.min(8, Math.max(1, input.count ?? 4));
  const results = [];
  for (let i = 0; i < count; i += 1) {
    const surface = ALL_PULSE_SURFACES[i % ALL_PULSE_SURFACES.length];
    results.push(await generateAndPublishPulse({
      surface,
      actorUserId: input.actorUserId,
      fetchImpl: input.fetchImpl,
      rng: input.rng,
    }));
  }
  return {
    success: results.some(result => result.success),
    posted: results.filter(result => result.success).length,
    results,
  };
}

export function listMemoryPulseComments() {
  return [...memory.socialComments];
}

export async function resetSkyPulseMemoryForTests() {
  memory.settings.clear();
  memory.audit = [];
  memory.topics = [];
  memory.nextAudit = 1;
  memory.socialPosts = [];
  memory.socialComments = [];
  memory.socialLikes = [];
  memory.nextSocial = 1;
  memory.nextComment = 1;
  memory.personaMemory = [];
  memory.delayedJobs = [];
  memory.nextJob = 1;
  memory.presence = null;
  memory.userReplies = [];
  await withDb(async db => {
    await db.delete(skyPulseSettings);
    await db.delete(skyPulseAuditLog);
    await db.delete(skyPulseTopicLog);
    return true;
  });
}
