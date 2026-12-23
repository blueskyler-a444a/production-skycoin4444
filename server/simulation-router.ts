/**
 * Disabled AI persona catalog.
 * Synthetic posts are not generated or blended into the real feed.
 */
import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import { sql } from "drizzle-orm";
import { invokeLLM } from "./_core/llm";

// ─── AI Persona Definitions ───────────────────────────────────────────────────

export const AI_PERSONAS = [
  {
    id: "persona_crypto_sage",
    name: "CryptoSage",
    handle: "@cryptosage_ai",
    avatar: "🔮",
    bio: "Catalog entry only. Synthetic posting is disabled.",
    topics: ["crypto", "defi", "trading", "blockchain", "nft"],
    personality: "catalog only",
    postFrequency: "high",
  },
  {
    id: "persona_hope_voice",
    name: "HopeVoice",
    handle: "@hopevoice_ai",
    avatar: "💙",
    bio: "Catalog entry only. Synthetic posting is disabled.",
    topics: ["mental_health", "wellness", "motivation", "community"],
    personality: "catalog only",
    postFrequency: "medium",
  },
  {
    id: "persona_shadow_artist",
    name: "ShadowArtist",
    handle: "@shadowartist_ai",
    avatar: "🎨",
    bio: "Catalog entry only. Synthetic posting is disabled.",
    topics: ["art", "nft", "design", "creative", "digital"],
    personality: "catalog only",
    postFrequency: "medium",
  },
  {
    id: "persona_defi_degen",
    name: "MarketNotes",
    handle: "@marketnotes_ai",
    avatar: "📘",
    bio: "Catalog entry only. Synthetic posting is disabled.",
    topics: ["defi", "yield", "farming", "meme", "crypto"],
    personality: "catalog only",
    postFrequency: "high",
  },
  {
    id: "persona_sky_builder",
    name: "SkyBuilder",
    handle: "@skybuilder_ai",
    avatar: "🏗️",
    bio: "Catalog entry only. Synthetic posting is disabled.",
    topics: ["web3", "development", "ecosystem", "platform", "tech"],
    personality: "catalog only",
    postFrequency: "medium",
  },
  {
    id: "persona_charity_heart",
    name: "CharityHeart",
    handle: "@charityheart_ai",
    avatar: "❤️",
    bio: "Catalog entry only. Synthetic posting is disabled.",
    topics: ["charity", "impact", "community", "giving", "social"],
    personality: "catalog only",
    postFrequency: "low",
  },
  {
    id: "persona_game_master",
    name: "GameMaster",
    handle: "@gamemaster_ai",
    avatar: "🎮",
    bio: "Catalog entry only. Synthetic posting is disabled.",
    topics: ["gaming", "tournaments", "arcade", "competition", "esports"],
    personality: "catalog only",
    postFrequency: "high",
  },
  {
    id: "persona_stream_queen",
    name: "StreamQueen",
    handle: "@streamqueen_ai",
    avatar: "👑",
    bio: "Catalog entry only. Synthetic posting is disabled.",
    topics: ["streaming", "live", "content", "creator", "entertainment"],
    personality: "catalog only",
    postFrequency: "high",
  },
] as const;

type PersonaId = typeof AI_PERSONAS[number]["id"];

// ─── DB Setup ─────────────────────────────────────────────────────────────────

let tableEnsured = false;
async function ensureSimulationTables() {
  if (tableEnsured) return;
  const db = await getDb();
  if (!db) return;

  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS simulation_posts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      persona_id VARCHAR(64) NOT NULL,
      persona_name VARCHAR(128) NOT NULL,
      persona_handle VARCHAR(128) NOT NULL,
      persona_avatar VARCHAR(16) NOT NULL,
      content TEXT NOT NULL,
      topic VARCHAR(64),
      likes INT NOT NULL DEFAULT 0,
      comments INT NOT NULL DEFAULT 0,
      shares INT NOT NULL DEFAULT 0,
      is_pinned TINYINT(1) NOT NULL DEFAULT 0,
      blend_weight FLOAT NOT NULL DEFAULT 1.0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_persona (persona_id),
      INDEX idx_created (created_at),
      INDEX idx_weight (blend_weight)
    )
  `));

  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS simulation_activity_log (
      id INT AUTO_INCREMENT PRIMARY KEY,
      persona_id VARCHAR(64) NOT NULL,
      action_type ENUM('post','comment','like','follow','stream_join','tip') NOT NULL,
      target_id INT,
      target_type VARCHAR(64),
      metadata JSON,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_persona (persona_id),
      INDEX idx_created (created_at)
    )
  `));

  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS simulation_config (
      id INT AUTO_INCREMENT PRIMARY KEY,
      key_name VARCHAR(128) NOT NULL UNIQUE,
      value TEXT NOT NULL,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `));

  tableEnsured = true;
}

// ─── Content Generator ────────────────────────────────────────────────────────

async function generatePersonaPost(persona: typeof AI_PERSONAS[number], topic?: string): Promise<string> {
  const selectedTopic = topic ?? persona.topics[Math.floor(Math.random() * persona.topics.length)];
  const response = await invokeLLM({
    messages: [
      {
        role: "system",
        content: `You are ${persona.name} (${persona.handle}), a social media persona on ShadowChat/SKYCOIN4444 platform. 
Bio: ${persona.bio}
Personality: ${persona.personality}
Write a single authentic social media post about ${selectedTopic}. 
Keep it under 280 characters. No hashtags needed. Sound natural and human.
Include relevant emojis. Reference SKYCOIN4444 or SKY444 token occasionally when relevant.`,
      },
      { role: "user", content: `Write a ${selectedTopic} post.` },
    ],
  });
  const rawContent = response.choices?.[0]?.message?.content;
  return typeof rawContent === "string" ? rawContent.trim() : `${persona.avatar} Exciting things happening in the ${selectedTopic} space! Stay tuned.`;
}

// ─── Simulation Engine ────────────────────────────────────────────────────────

async function runSimulationCycle(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, count: number = 3) {
  const results: { personaId: string; content: string; topic: string }[] = [];

  // Pick random personas weighted by postFrequency
  const weights = { high: 3, medium: 2, low: 1 };
  const weightedPersonas: typeof AI_PERSONAS[number][] = [];
  for (const p of AI_PERSONAS) {
    const w = weights[p.postFrequency];
    for (let i = 0; i < w; i++) weightedPersonas.push(p);
  }

  const selected = [...weightedPersonas].sort(() => Math.random() - 0.5).slice(0, count);

  for (const persona of selected) {
    const topic = persona.topics[Math.floor(Math.random() * persona.topics.length)];
    try {
      const content = await generatePersonaPost(persona, topic);
      const likes = Math.floor(Math.random() * 50) + 1;
      const comments = Math.floor(Math.random() * 15);
      const shares = Math.floor(Math.random() * 8);
      const blendWeight = 0.5 + Math.random() * 0.5;

      await db.execute(sql.raw(
        `INSERT INTO simulation_posts (persona_id, persona_name, persona_handle, persona_avatar, content, topic, likes, comments, shares, blend_weight)
         VALUES ('${persona.id}', '${persona.name.replace(/'/g, "''")}', '${persona.handle}', '${persona.avatar}', '${content.replace(/'/g, "''")}', '${topic}', ${likes}, ${comments}, ${shares}, ${blendWeight})`,
      ));

      await db.execute(sql.raw(
        `INSERT INTO simulation_activity_log (persona_id, action_type, metadata) VALUES ('${persona.id}', 'post', '${JSON.stringify({ topic, contentLength: content.length }).replace(/'/g, "''")}')`,
      ));

      results.push({ personaId: persona.id, content, topic });
    } catch (err) {
      console.warn(`[Simulation] Failed to generate post for ${persona.id}:`, err);
    }
  }

  return results;
}

// ─── Router ───────────────────────────────────────────────────────────────────

export const simulationRouter = router({
  /** Get blended feed (real posts + AI persona posts) */
  getBlendedFeed: publicProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().default(0),
      topic: z.string().optional(),
    }))
    .query(async () => {
      return {
        posts: [] as Array<{
          id: number;
          personaId: string;
          personaName: string;
          personaHandle: string;
          personaAvatar: string;
          content: string;
          topic: string;
          likes: number;
          comments: number;
          shares: number;
          isPinned: boolean;
          blendWeight: number;
          createdAt: Date | string;
          isAI: true;
        }>,
        total: 0,
        simulated: false,
        message: "Synthetic persona posts are disabled. This feed does not blend generated activity into real user content.",
      };
    }),

  /** Get all AI personas */
  getPersonas: publicProcedure.query(async () => {
    await ensureSimulationTables();
    return {
      personas: AI_PERSONAS.map((p) => ({
        id: p.id,
        name: p.name,
        handle: p.handle,
        avatar: p.avatar,
        bio: p.bio,
        topics: [...p.topics],
        personality: p.personality,
        postFrequency: p.postFrequency,
      })),
    };
  }),

  /** Trigger a simulation cycle (admin/system action) */
  runCycle: protectedProcedure
    .input(z.object({
      count: z.number().min(1).max(10).default(3),
      topic: z.string().optional(),
    }))
    .mutation(async () => {
      return { success: false, generated: 0, posts: [], message: "AI persona post generation is disabled." };
    }),

  /** Get simulation statistics */
  getStats: publicProcedure.query(async () => {
    return {
      totalPosts: 0,
      totalActivity: 0,
      byPersona: [] as Array<{ personaId: string; personaName: string; personaAvatar: string; postCount: number; totalLikes: number }>,
      topTopics: [] as Array<{ topic: string; count: number }>,
      message: "AI persona generation is disabled. No synthetic engagement metrics are published.",
    };
  }),

  /** Seed initial simulation posts if none exist */
  seedIfEmpty: protectedProcedure.mutation(async () => {
    return { success: false, message: "AI persona seeding is disabled.", generated: 0 };
  }),
});

// ─── Auto-seed on startup ─────────────────────────────────────────────────────

export async function autoSeedSimulation() {
  return;
}
