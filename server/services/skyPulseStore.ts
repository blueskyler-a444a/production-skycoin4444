import { desc, eq, sql } from "drizzle-orm";
import { DROPSHIP_CATALOG } from "@shared/dropship-catalog";
import { SKY_SCHOOL_TRACKS } from "@shared/sky-school-catalog";
import { SUPER_SHOP_CATALOG } from "@shared/super-shop-catalog";
import { getDb } from "../db";
import {
  imageboardPosts,
  imageboardThreads,
  imageboards,
  posts,
  skyPulseAuditLog,
  skyPulseSettings,
  skyPulseTopicLog,
  users,
} from "../../drizzle/schema";
import * as boards from "../imageboards-store";
import {
  SKY_PULSE_PERSONAS,
  defaultLiveContext,
  generatePulseDraft,
  personaById,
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
  nextSocial: 1,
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
    return {
      shopDrops: SUPER_SHOP_CATALOG.slice(0, 6).map(item => item.title),
      dropshipItems: DROPSHIP_CATALOG.slice(0, 6).map(item => item.title),
      schoolCourses: SKY_SCHOOL_TRACKS.map(track => track.title),
      wagerNotes: fallback.wagerNotes,
      boardTopics: topics.length ? topics : fallback.boardTopics,
    } satisfies LivePulseContext;
  });
  if (dbResult) return dbResult;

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
  return { ...fallback, boardTopics: topics.length ? topics : fallback.boardTopics };
}

async function ensurePersonaUser(personaId: string): Promise<number | null> {
  const persona = personaById(personaId);
  if (!persona) return null;
  const openId = `skypulse:${persona.id}`;
  const dbResult = await withDb(async db => {
    const [existing] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
    if (existing) return existing.id;
    await db.insert(users).values({
      openId,
      name: persona.displayName,
      displayName: persona.displayName,
      username: persona.handle,
      loginMethod: "skypulse-host",
      bio: "Community host. Posts are labeled AI Host.",
      role: "user",
    });
    const [created] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
    return created?.id ?? null;
  });
  return dbResult;
}

function enabledSurfaces(runtime: SkyPulseRuntime): PulseSurface[] {
  const surfaces: PulseSurface[] = [];
  if (runtime.boardsThreads) surfaces.push("boards-thread");
  if (runtime.boardsReplies) surfaces.push("boards-reply");
  if (runtime.socialPosts) surfaces.push("social");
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

async function publishDraft(draft: PulseDraft, actorUserId: number | null) {
  const persona = personaById(draft.personaId);
  if (!persona) return { success: false as const, error: "Unknown persona." };

  if (draft.surface === "social") {
    const authorId = await ensurePersonaUser(persona.id);
    const dbResult = authorId
      ? await withDb(async db => {
        const inserted = await db.insert(posts).values({
          authorId,
          type: "text",
          content: draft.content,
          visibility: "public",
          isPulseHost: true,
          authorBadge: "AI Host",
        });
        const socialPostId = Number((inserted as any)?.[0]?.insertId ?? (inserted as any)?.insertId ?? 0);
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
        authorBadge: "AI Host",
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
    return { success: true as const, audit, socialPostId };
  }

  const slug = draft.boardSlug || persona.boards[0] || "general";
  if (draft.surface === "boards-thread") {
    const created = await boards.createThread({
      slug,
      subject: draft.subject || draft.content.slice(0, 80),
      content: draft.content,
      actor: { userId: null, username: persona.displayName },
      pulse: { displayName: persona.displayName },
    });
    if (!created.success) return created;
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
  const threadId = draft.threadId || context.boardTopics.find(topic => topic.slug === slug)?.threadId || context.boardTopics[0]?.threadId;
  if (!threadId) return { success: false as const, error: "No live thread to reply to." };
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
  const persona = input.personaId
    ? personaById(input.personaId) ?? pickEnabledPersona(enabledIds, input.rng)
    : pickEnabledPersona(enabledIds, input.rng);
  if (!persona || runtime.personasEnabled[persona.id] === false) {
    return { success: false as const, error: "No enabled SkyPulse persona." };
  }
  const surface = pickSurface(runtime, input.surface ?? "mix", input.rng);
  if (!surface) return { success: false as const, error: "All SkyPulse surfaces are disabled." };
  const recentTopics = await listRecentTopics(40);
  const context = await loadLivePulseContext();
  const draft = await generatePulseDraft({
    persona,
    surface,
    recentTopics,
    context,
    fetchImpl: input.fetchImpl,
    rng: input.rng,
  });
  if (!draft) return { success: false as const, error: "SkyPulse could not find a fresh topic." };
  return publishDraft(draft, input.actorUserId ?? null);
}

export async function resetSkyPulseMemoryForTests() {
  memory.settings.clear();
  memory.audit = [];
  memory.topics = [];
  memory.nextAudit = 1;
  memory.socialPosts = [];
  memory.nextSocial = 1;
  await withDb(async db => {
    await db.delete(skyPulseSettings);
    await db.delete(skyPulseAuditLog);
    await db.delete(skyPulseTopicLog);
    return true;
  });
}
