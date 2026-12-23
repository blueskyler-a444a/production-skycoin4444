import { DROPSHIP_CATALOG } from "@shared/dropship-catalog";
import { IMAGEBOARD_SEED } from "@shared/imageboards";
import { SKY_SCHOOL_TRACKS } from "@shared/sky-school-catalog";
import { SUPER_SHOP_CATALOG } from "@shared/super-shop-catalog";
import { SKY_PULSE_FALLBACKS, type PulseFallback, type PulseSurface } from "./skyPulseFallbacks";

export type { PulseSurface };

export type SkyPulsePersona = {
  id: string;
  displayName: string;
  handle: string;
  voice: string;
  boards: string[];
};

export type LivePulseContext = {
  shopDrops: string[];
  dropshipItems: string[];
  schoolCourses: string[];
  wagerNotes: string[];
  boardTopics: Array<{ slug: string; threadId: number; subject: string; excerpt: string; opPostId: number | null }>;
};

export type PulseDraft = {
  personaId: string;
  surface: PulseSurface;
  boardSlug: string | null;
  subject: string;
  content: string;
  topicKey: string;
  source: "groq" | "fallback";
  quotePostId: number | null;
  threadId: number | null;
};

export const SKY_PULSE_PERSONAS: SkyPulsePersona[] = [
  {
    id: "late-night-dev",
    displayName: "afterhours compile",
    handle: "afterhours",
    voice: "late-night systems developer. terse, tired, specific. talks about deploys, logs, and mistakes. lowercase is fine.",
    boards: ["dev", "ai"],
  },
  {
    id: "bargain-hunter",
    displayName: "rack runner",
    handle: "rackrunner",
    voice: "streetwear and dropship bargain hunter. casual, practical, cares about fabric, fit, and whether a listing is unbranded.",
    boards: ["general", "crypto"],
  },
  {
    id: "arcade-regular",
    displayName: "cabinet regular",
    handle: "cabinetreg",
    voice: "Charity Wager arcade regular. playful, competitive without being sweaty, always remembers stakes are sandbox.",
    boards: ["gaming", "charity"],
  },
  {
    id: "school-learner",
    displayName: "night class",
    handle: "nightclass",
    voice: "curious Sky School learner. earnest, a little unsure, asks real questions, admits when a lesson finally clicked.",
    boards: ["dev", "ai", "general"],
  },
  {
    id: "noir-poster",
    displayName: "wet neon",
    handle: "wetneon",
    voice: "dry-humored cyber-noir board poster. short, wry, allergic to speeches. greentext is allowed.",
    boards: ["general", "crypto", "ai"],
  },
  {
    id: "language-traveler",
    displayName: "platform hopper",
    handle: "hopper",
    voice: "language-exchange traveler. warm, slightly awkward, curious about tone and false friends. never lectures.",
    boards: ["general", "charity"],
  },
  {
    id: "charity-regular",
    displayName: "receipts first",
    handle: "receiptsfirst",
    voice: "community regular who cares about charity transparency. plainspoken, allergic to guilt trips, wants clear updates.",
    boards: ["charity", "gaming"],
  },
];

export const ROBOTIC_TROPES = [
  /\bdelve\b/i,
  /\btapestry\b/i,
  /in today's fast-paced world/i,
  /\bgame-changer\b/i,
  /let's dive in/i,
  /lets dive in/i,
  /\bas an ai\b/i,
  /\bas a language model\b/i,
  /it's important to note/i,
  /in conclusion/i,
  /\bunlock the power\b/i,
  /\bin the ever-evolving\b/i,
  /\bcertainly[,!]/i,
  /i'd be happy to/i,
  /\bfurthermore\b/i,
  /\bmoreover\b/i,
];

const GROQ_MODEL = "llama-3.1-8b-instant";

export function personaById(id: string): SkyPulsePersona | undefined {
  return SKY_PULSE_PERSONAS.find(persona => persona.id === id);
}

export function topicKeyFrom(text: string): string {
  return text
    .toLowerCase()
    .replace(/>>\d+/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "untitled";
}

export function containsRoboticTropes(text: string): boolean {
  const value = text.trim();
  if (!value) return true;
  if (ROBOTIC_TROPES.some(pattern => pattern.test(value))) return true;
  const lines = value.split("\n").map(line => line.trim()).filter(Boolean);
  const bulletLines = lines.filter(line => /^([-*•]|\d+\.)\s+/.test(line));
  if (bulletLines.length >= 3) return true;
  if (/^#{1,6}\s/m.test(value)) return true;
  if (/\b(firstly|secondly|thirdly)\b/i.test(value)) return true;
  const sentences = value.split(/[.!?]+/).map(part => part.trim()).filter(Boolean);
  if (sentences.length >= 4) {
    const lengths = sentences.map(sentence => sentence.split(/\s+/).length);
    const avg = lengths.reduce((sum, n) => sum + n, 0) / lengths.length;
    const symmetric = lengths.every(length => Math.abs(length - avg) <= 1.5);
    if (symmetric && avg >= 12) return true;
  }
  return false;
}

export function sanitizePulseText(text: string, max = 900): string {
  return text.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").trim().slice(0, max);
}

export function isDuplicateTopic(topicKey: string, recent: string[]): boolean {
  const needle = topicKeyFrom(topicKey);
  return recent.some(item => {
    const hay = topicKeyFrom(item);
    return hay === needle || hay.includes(needle) || needle.includes(hay);
  });
}

export function pickEnabledPersona(
  enabledIds: string[],
  rng: () => number = Math.random,
): SkyPulsePersona | null {
  const pool = SKY_PULSE_PERSONAS.filter(persona => enabledIds.includes(persona.id));
  if (pool.length === 0) return null;
  return pool[Math.floor(rng() * pool.length)] ?? pool[0] ?? null;
}

export function defaultLiveContext(): LivePulseContext {
  return {
    shopDrops: SUPER_SHOP_CATALOG.slice(0, 6).map(item => item.title),
    dropshipItems: DROPSHIP_CATALOG.slice(0, 6).map(item => item.title),
    schoolCourses: SKY_SCHOOL_TRACKS.map(track => track.title),
    wagerNotes: ["Charity arcade scores stay sandbox SKY444T only.", "Wagers stay paused when the operator pause flag is on."],
    boardTopics: IMAGEBOARD_SEED.map(board => ({
      slug: board.slug,
      threadId: 0,
      subject: board.title,
      excerpt: board.description,
      opPostId: null,
    })),
  };
}

function fillQuote(content: string, quotePostId: number | null): string {
  if (!quotePostId) return content.replace(/>>\{id\}\n?/g, "").trim();
  return content.replaceAll(">>{id}", `>>${quotePostId}`);
}

export function pickFallbackDraft(input: {
  persona: SkyPulsePersona;
  surface: PulseSurface;
  recentTopics: string[];
  context: LivePulseContext;
  rng?: () => number;
}): PulseDraft | null {
  const rng = input.rng ?? Math.random;
  const candidates = SKY_PULSE_FALLBACKS.filter(item =>
    item.personaId === input.persona.id
    && item.surface === input.surface
    && !isDuplicateTopic(item.topicKey, input.recentTopics),
  );
  const pool = candidates.length > 0
    ? candidates
    : SKY_PULSE_FALLBACKS.filter(item => item.surface === input.surface && !isDuplicateTopic(item.topicKey, input.recentTopics));
  if (pool.length === 0) return null;
  const picked = pool[Math.floor(rng() * pool.length)] as PulseFallback;
  const thread = input.surface === "boards-reply"
    ? input.context.boardTopics.find(topic => topic.threadId && topic.slug === (picked.boardSlug || input.persona.boards[0]))
      ?? input.context.boardTopics.find(topic => topic.threadId)
      ?? null
    : null;
  const quoteTarget = thread?.opPostId ?? null;
  return {
    personaId: picked.personaId,
    surface: input.surface,
    boardSlug: thread?.slug ?? picked.boardSlug ?? input.persona.boards[0] ?? "general",
    subject: picked.subject ?? "",
    content: fillQuote(picked.content, quoteTarget),
    topicKey: picked.topicKey,
    source: "fallback",
    quotePostId: quoteTarget,
    threadId: thread?.threadId || null,
  };
}

function groqEndpoint(): string {
  const base = (process.env.BUILT_IN_FORGE_API_URL || "https://api.groq.com/openai").replace(/\/$/, "");
  return `${base}/v1/chat/completions`;
}

function buildPrompt(persona: SkyPulsePersona, surface: PulseSurface, context: LivePulseContext): string {
  const boardLine = context.boardTopics.slice(0, 6).map(topic =>
    `/${topic.slug} #${topic.threadId || "new"} ${topic.subject}: ${topic.excerpt.slice(0, 90)}`,
  ).join(" | ");
  return [
    `You are ${persona.displayName}, a community host on SKYCOIN4444.`,
    `Voice: ${persona.voice}`,
    `Write one ${surface} message. Sound like a person posting from their phone, not a brand account.`,
    "Rules:",
    "- Use contractions. Mix short punches with the occasional 2-3 sentence thought.",
    "- Ask a real open question sometimes. Do not wrap up with a moral.",
    "- Never use: delve, tapestry, in today's fast-paced world, game-changer, let's dive in, as an AI, furthermore, moreover, firstly.",
    "- No bullet essays, no markdown headers, no symmetrical corporate cadence.",
    "- Stay lawful. No private data, no real-money claims, no seed phrases.",
    "- Ground the note in this live context when it fits naturally:",
    `Super Shop: ${context.shopDrops.join(", ") || "none"}`,
    `Dropship: ${context.dropshipItems.join(", ") || "none"}`,
    `Sky School: ${context.schoolCourses.join(", ") || "none"}`,
    `Charity/arcade: ${context.wagerNotes.join(" ")}`,
    `Boards: ${boardLine || "quiet"}`,
    surface === "boards-reply" ? "If a real post id is listed, you may quote it as >>id." : "Do not invent >>id quotes unless a real id is listed.",
    'Return JSON only: {"subject":"optional short subject","content":"the post","topicKey":"short-kebab-topic"}',
  ].join("\n");
}

function parseDraftJson(raw: string): { subject: string; content: string; topicKey: string } | null {
  const trimmed = raw.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  try {
    const parsed = JSON.parse(trimmed) as { subject?: unknown; content?: unknown; topicKey?: unknown };
    const content = sanitizePulseText(String(parsed.content ?? ""));
    if (!content) return null;
    return {
      subject: sanitizePulseText(String(parsed.subject ?? ""), 160),
      content,
      topicKey: topicKeyFrom(String(parsed.topicKey || content)),
    };
  } catch {
    const content = sanitizePulseText(trimmed);
    if (!content || content.startsWith("{")) return null;
    return { subject: "", content, topicKey: topicKeyFrom(content) };
  }
}

export async function generateWithGroq(input: {
  persona: SkyPulsePersona;
  surface: PulseSurface;
  context: LivePulseContext;
  fetchImpl?: typeof fetch;
}): Promise<{ subject: string; content: string; topicKey: string } | null> {
  const key = process.env.BUILT_IN_FORGE_API_KEY || "";
  if (!key) return null;
  const fetchImpl = input.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(groqEndpoint(), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        temperature: 0.95,
        max_tokens: 280,
        messages: [
          { role: "system", content: "You write casual community posts. Output JSON only. Never mention being an AI." },
          { role: "user", content: buildPrompt(input.persona, input.surface, input.context) },
        ],
      }),
    });
    if (!response.ok) return null;
    const body = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const raw = body.choices?.[0]?.message?.content ?? "";
    return parseDraftJson(raw);
  } catch {
    return null;
  }
}

export async function generatePulseDraft(input: {
  persona: SkyPulsePersona;
  surface: PulseSurface;
  recentTopics: string[];
  context?: LivePulseContext;
  fetchImpl?: typeof fetch;
  rng?: () => number;
}): Promise<PulseDraft | null> {
  const context = input.context ?? defaultLiveContext();
  const groq = await generateWithGroq({
    persona: input.persona,
    surface: input.surface,
    context,
    fetchImpl: input.fetchImpl,
  });
  if (groq && !containsRoboticTropes(`${groq.subject}\n${groq.content}`) && !isDuplicateTopic(groq.topicKey, input.recentTopics)) {
    const replyTarget = input.surface === "boards-reply"
      ? context.boardTopics.find(topic => topic.threadId && topic.slug === input.persona.boards[0])
        ?? context.boardTopics.find(topic => topic.threadId)
      : null;
    let content = groq.content;
    if (input.surface === "boards-reply" && replyTarget?.opPostId && !content.includes(`>>${replyTarget.opPostId}`)) {
      content = `>>${replyTarget.opPostId}\n${content}`;
    }
    return {
      personaId: input.persona.id,
      surface: input.surface,
      boardSlug: replyTarget?.slug ?? input.persona.boards[0] ?? "general",
      subject: groq.subject,
      content,
      topicKey: groq.topicKey,
      source: "groq",
      quotePostId: replyTarget?.opPostId ?? null,
      threadId: replyTarget?.threadId || null,
    };
  }
  return pickFallbackDraft({
    persona: input.persona,
    surface: input.surface,
    recentTopics: input.recentTopics,
    context,
    rng: input.rng,
  });
}
