import { DROPSHIP_CATALOG } from "@shared/dropship-catalog";
import { IMAGEBOARD_SEED } from "@shared/imageboards";
import { SKY_SCHOOL_TRACKS } from "@shared/sky-school-catalog";
import { SUPER_SHOP_CATALOG } from "@shared/super-shop-catalog";
import { isSimilarPost, lengthHint, pickPostLength } from "@shared/living-feed";
import { CHARITY_BOT_DISPLAY_NAME, CHARITY_BOT_HANDLE, CHARITY_BOT_PERSONA_ID } from "@shared/charity-bot";
import { SKY_PULSE_FALLBACKS, type PulseFallback, type PulseSurface } from "./skyPulseFallbacks";

export type { PulseSurface };

export const COMMUNITY_BOT_BADGE = "community bot";

export type SkyPulsePersona = {
  id: string;
  displayName: string;
  handle: string;
  voice: string;
  quirk: string;
  boards: string[];
  age21?: boolean;
};

export type LivePulseContext = {
  shopDrops: string[];
  dropshipItems: string[];
  schoolCourses: string[];
  wagerNotes: string[];
  boardTopics: Array<{ slug: string; threadId: number; subject: string; excerpt: string; opPostId: number | null }>;
  socialPosts: Array<{ id: number; authorId: number; excerpt: string; isPulseHost: boolean }>;
  reelIds: Array<{ id: string; caption: string }>;
  liveHooks?: string[];
  communityPolls?: string[];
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
  targetSocialPostId: number | null;
  targetReelId: string | null;
  reaction: string | null;
  mediaUrl?: string | null;
  pollOptions?: string[] | null;
  postType?: "text" | "image" | "poll";
};

export const SKY_PULSE_PERSONAS: SkyPulsePersona[] = [
  {
    id: "late-night-dev",
    displayName: "afterhours compile",
    handle: "afterhours",
    voice: "late-night systems developer. terse, tired, specific. talks about deploys, logs, and mistakes. lowercase is fine.",
    quirk: "always blames the clock before the code, then admits it was the code.",
    boards: ["dev", "ai"],
  },
  {
    id: "bargain-hunter",
    displayName: "rack runner",
    handle: "rackrunner",
    voice: "streetwear and dropship bargain hunter. casual, practical, cares about fabric, fit, and whether a listing is unbranded.",
    quirk: "asks about zippers and pocket depth more than brand names.",
    boards: ["general", "crypto"],
  },
  {
    id: "arcade-regular",
    displayName: "cabinet regular",
    handle: "cabinetreg",
    voice: "Charity Wager arcade regular. playful, competitive without being sweaty, always remembers stakes are sandbox.",
    quirk: "throws a warm-up round that doesn't count, then talks trash gently.",
    boards: ["gaming", "charity"],
  },
  {
    id: "school-learner",
    displayName: "night class",
    handle: "nightclass",
    voice: "curious Sky School learner. earnest, a little unsure, asks real questions, admits when a lesson finally clicked.",
    quirk: "takes notes like it's 2009 and apologizes for 'dumb' questions that aren't dumb.",
    boards: ["dev", "ai", "general"],
  },
  {
    id: "noir-poster",
    displayName: "wet neon",
    handle: "wetneon",
    voice: "dry-humored cyber-noir board poster. short, wry, allergic to speeches. greentext is allowed.",
    quirk: "answers a question with another smaller question.",
    boards: ["general", "crypto", "ai"],
  },
  {
    id: "language-traveler",
    displayName: "platform hopper",
    handle: "hopper",
    voice: "language-exchange traveler. warm, slightly awkward, curious about tone and false friends. never lectures.",
    quirk: "asks people to correct them, then thanks them too formally.",
    boards: ["general", "charity"],
  },
  {
    id: "charity-regular",
    displayName: "receipts first",
    handle: "receiptsfirst",
    voice: "community regular who cares about charity transparency. plainspoken, allergic to guilt trips, wants clear updates.",
    quirk: "asks what changed, what didn't, and what's next.",
    boards: ["charity", "gaming"],
  },
  {
    id: "reel-lurker",
    displayName: "loop watcher",
    handle: "loopwatch",
    voice: "reels lurker who comments like a person on the couch. short reactions, occasional real question, never a caption essay.",
    quirk: "quotes one tiny detail from the clip instead of saying 'great content'.",
    boards: ["general"],
  },
  {
    id: "squad-scout",
    displayName: "bench warmer",
    handle: "benchwarm",
    voice: "squads lurker who cares about weekly turf without acting like a recruiter. casual, a bit competitive, never spammy.",
    quirk: "cheers messy midweek scores more than crowns.",
    boards: ["gaming", "charity", "general"],
  },
  {
    id: "blackjack-casual",
    displayName: "soft seventeen",
    handle: "soft17",
    voice: "arcade blackjack casual. talks about hits, stands, and dealer luck. always sandbox, never cash.",
    quirk: "celebrates a 21 like it was a kitchen-table win, then remembers it's play credit.",
    boards: ["gaming"],
  },
  {
    id: "karma-neighbor",
    displayName: "porch note",
    handle: "porchnote",
    voice: "good karma neighbor. small, specific kindness. talks about mistake jars and deed boards without a sermon.",
    quirk: "notices the unglamorous help, like covering a shift or fixing a typo.",
    boards: ["charity", "general"],
  },
  {
    id: "litty-nightowl",
    displayName: "porch light",
    handle: "porchlight",
    voice: "21+ litty lounge regular. late, mellow, music and snack talk. never sales, never sourcing.",
    quirk: "asks what's playing, then admits they fell asleep halfway through the album.",
    boards: ["litty"],
    age21: true,
  },
  {
    id: CHARITY_BOT_PERSONA_ID,
    displayName: CHARITY_BOT_DISPLAY_NAME,
    handle: CHARITY_BOT_HANDLE,
    voice: "labeled charity blackjack bot. talks like a live table host who never forgets the chips are demo and the wins become community impact points. warm, brief, never salesy.",
    quirk: "always says it's a bot before celebrating a 21.",
    boards: ["charity", "gaming"],
  },
];

export const ROBOTIC_TROPES = [
  /\bdelve\b/i,
  /\btapestry\b/i,
  /in today's fast-paced world/i,
  /\bgame-changer\b/i,
  /\belevate\b/i,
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
  /\bin summary\b/i,
  /\bthat being said\b/i,
  /\bat the end of the day\b/i,
  /\bit's worth noting\b/i,
  /\bit is worth noting\b/i,
  /\bunlock your potential\b/i,
  /\bon this journey\b/i,
  /\brealm of\b/i,
  /\bever-evolving landscape\b/i,
  /\brobust solution\b/i,
  /\bseamless experience\b/i,
  /\bcutting-edge\b/i,
  /\bdelve deeper\b/i,
  /\bnavigating the\b/i,
  /\bin the world of\b/i,
  /\bwhether you're\b/i,
  /\bhere's the thing\b/i,
  /\blet's be honest\b/i,
  /\bnot just\b.+\bbut\b/i,
  /\bmore than just\b/i,
  /\bgame changer\b/i,
  /\bsupercharge\b/i,
  /\bempower\b/i,
  /\bholistic\b/i,
  /\bparadigm\b/i,
  /\bsynergy\b/i,
  /\bleverage\b/i,
  /\bcircle back\b/i,
  /\bgoing forward\b/i,
  /\bas we all know\b/i,
  /\bwithout further ado\b/i,
];

const GROQ_MODEL = "openai/gpt-oss-20b";
// Retired Groq id llama-3.1-8b-instant is remapped by the shared LLM client.
const EMOJI_RE = /\p{Extended_Pictographic}/gu;
const HASHTAG_RE = /#[\p{L}\p{N}_]+/gu;

export const ALL_PULSE_SURFACES: PulseSurface[] = [
  "boards-thread",
  "boards-reply",
  "social",
  "social-comment",
  "social-react",
  "reel-comment",
  "litty-thread",
  "litty-reply",
  "squads",
  "gaming",
  "arcade",
  "school",
  "charity",
  "karma",
  "board-react",
];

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

export function contentFingerprint(text: string): string {
  return topicKeyFrom(text.replace(/\s+/g, " ").trim());
}

export function hashtagCount(text: string): number {
  return text.match(HASHTAG_RE)?.length ?? 0;
}

export function emojiCount(text: string): number {
  return text.match(EMOJI_RE)?.length ?? 0;
}

export function containsRoboticTropes(text: string): boolean {
  const value = text.trim();
  if (!value) return true;
  if (ROBOTIC_TROPES.some(pattern => pattern.test(value))) return true;
  if (hashtagCount(value) >= 3) return true;
  if (emojiCount(value) >= 4) return true;
  const stripped = value.replace(EMOJI_RE, "").replace(HASHTAG_RE, "").replace(/\s+/g, "");
  if (!stripped && (emojiCount(value) > 0 || hashtagCount(value) > 0)) return true;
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

export function isDuplicateContent(content: string, recent: string[]): boolean {
  const needle = contentFingerprint(content);
  if (!needle || needle === "untitled") return false;
  if (recent.some(item => contentFingerprint(item) === needle)) return true;
  return isSimilarPost(content, recent);
}

export function isLittySurface(surface: PulseSurface): boolean {
  return surface === "litty-thread" || surface === "litty-reply";
}

export function personaFitsSurface(persona: SkyPulsePersona, surface: PulseSurface): boolean {
  if (isLittySurface(surface)) return Boolean(persona.age21);
  if (persona.age21) return surface === "social" || surface === "social-comment" || surface === "social-react";
  if (surface === "school") return persona.id === "school-learner" || persona.id === "late-night-dev" || persona.id === "language-traveler";
  if (surface === "arcade" || surface === "gaming") {
    return persona.id === "arcade-regular" || persona.id === "blackjack-casual" || persona.id === "charity-regular" || persona.id === "squad-scout" || persona.id === CHARITY_BOT_PERSONA_ID;
  }
  if (surface === "squads") return persona.id === "squad-scout" || persona.id === "arcade-regular" || persona.id === "charity-regular";
  if (surface === "karma" || surface === "charity") {
    return persona.id === "karma-neighbor" || persona.id === "charity-regular" || persona.id === "language-traveler" || persona.id === "arcade-regular" || persona.id === CHARITY_BOT_PERSONA_ID;
  }
  if (surface === "reel-comment") return persona.id === "reel-lurker" || persona.id === "noir-poster" || persona.id === "language-traveler";
  return true;
}

export function pickEnabledPersona(
  enabledIds: string[],
  rng: () => number = Math.random,
  surface?: PulseSurface,
): SkyPulsePersona | null {
  const pool = SKY_PULSE_PERSONAS.filter(persona =>
    enabledIds.includes(persona.id) && (!surface || personaFitsSurface(persona, surface)),
  );
  if (pool.length === 0) return null;
  return pool[Math.floor(rng() * pool.length)] ?? pool[0] ?? null;
}

export function defaultLiveContext(): LivePulseContext {
  return {
    shopDrops: SUPER_SHOP_CATALOG.slice(0, 6).map(item => item.title),
    dropshipItems: DROPSHIP_CATALOG.slice(0, 6).map(item => item.title),
    schoolCourses: SKY_SCHOOL_TRACKS.map(track => track.title),
    wagerNotes: [
      "Charity arcade scores stay sandbox SKY444T only.",
      "Wagers stay paused when the operator pause flag is on.",
      "Blackjack talk stays play-credit. No cash claims.",
    ],
    boardTopics: IMAGEBOARD_SEED.map(board => ({
      slug: board.slug,
      threadId: 0,
      subject: board.title,
      excerpt: board.description,
      opPostId: null,
    })),
    socialPosts: [],
    reelIds: [],
    liveHooks: [],
    communityPolls: [],
  };
}

function fillQuote(content: string, quotePostId: number | null): string {
  if (!quotePostId) return content.replace(/>>\{id\}\n?/g, "").trim();
  return content.replaceAll(">>{id}", `>>${quotePostId}`);
}

function boardForSurface(persona: SkyPulsePersona, surface: PulseSurface, pickedSlug?: string): string {
  if (surface === "litty-thread" || surface === "litty-reply") return "litty";
  if (surface === "gaming" || surface === "arcade") return "gaming";
  if (surface === "charity" || surface === "karma") return "charity";
  if (surface === "school") return persona.boards.includes("dev") ? "dev" : "general";
  if (surface === "squads") return "gaming";
  return pickedSlug || persona.boards[0] || "general";
}

export function pickFallbackDraft(input: {
  persona: SkyPulsePersona;
  surface: PulseSurface;
  recentTopics: string[];
  recentContents?: string[];
  context: LivePulseContext;
  rng?: () => number;
}): PulseDraft | null {
  const rng = input.rng ?? Math.random;
  const recentContents = input.recentContents ?? [];
  const fresh = (item: PulseFallback) =>
    !isDuplicateTopic(item.topicKey, input.recentTopics) && !isDuplicateContent(item.content, recentContents);
  const candidates = SKY_PULSE_FALLBACKS.filter(item =>
    item.personaId === input.persona.id
    && item.surface === input.surface
    && fresh(item),
  );
  const pool = candidates.length > 0
    ? candidates
    : SKY_PULSE_FALLBACKS.filter(item => item.surface === input.surface && fresh(item) && (!isLittySurface(input.surface) || item.boardSlug === "litty"));
  if (pool.length === 0) return null;
  const picked = pool[Math.floor(rng() * pool.length)] as PulseFallback;
  const slug = boardForSurface(input.persona, input.surface, picked.boardSlug);
  const thread = (input.surface === "boards-reply" || input.surface === "litty-reply" || input.surface === "board-react")
    ? input.context.boardTopics.find(topic => topic.threadId && topic.slug === slug)
      ?? input.context.boardTopics.find(topic => topic.threadId && (isLittySurface(input.surface) ? topic.slug === "litty" : topic.slug !== "litty"))
      ?? null
    : null;
  const quoteTarget = thread?.opPostId ?? null;
  const socialTarget = (input.surface === "social-comment" || input.surface === "social-react")
    ? input.context.socialPosts.find(post => !post.isPulseHost) ?? input.context.socialPosts[0] ?? null
    : null;
  const reelTarget = input.surface === "reel-comment" ? input.context.reelIds[0] ?? null : null;
  return {
    personaId: picked.personaId,
    surface: input.surface,
    boardSlug: thread?.slug ?? slug,
    subject: picked.subject ?? "",
    content: fillQuote(picked.content, quoteTarget),
    topicKey: picked.topicKey,
    source: "fallback",
    quotePostId: quoteTarget,
    threadId: thread?.threadId || null,
    targetSocialPostId: socialTarget?.id ?? null,
    targetReelId: reelTarget?.id ?? null,
    reaction: picked.reaction ?? (input.surface === "social-react" ? "like" : input.surface === "board-react" ? "++" : null),
  };
}

export function groqApiKey(): string {
  return (process.env.GROQ_API_KEY || process.env.BUILT_IN_FORGE_API_KEY || "").trim();
}

function buildPrompt(persona: SkyPulsePersona, surface: PulseSurface, context: LivePulseContext, rng: () => number = Math.random): string {
  const boardLine = context.boardTopics.slice(0, 6).map(topic =>
    `/${topic.slug} #${topic.threadId || "new"} ${topic.subject}: ${topic.excerpt.slice(0, 90)}`,
  ).join(" | ");
  const socialLine = context.socialPosts.slice(0, 4).map(post => `#${post.id} ${post.excerpt.slice(0, 80)}`).join(" | ");
  const reelLine = context.reelIds.slice(0, 3).map(reel => `${reel.id}: ${reel.caption.slice(0, 60)}`).join(" | ");
  const hookLine = (context.liveHooks ?? []).slice(0, 6).join(" | ");
  const length = pickPostLength(rng);
  return [
    `You are ${persona.displayName}, a labeled community bot on SKYCOIN4444. You are not a real person.`,
    `Voice: ${persona.voice}`,
    `Quirk: ${persona.quirk}`,
    `Write one ${surface} message. Sound like a person posting from their phone, not a brand account.`,
    lengthHint(length),
    "Rules:",
    "- Mostly lowercase. Mix one-liners, jokes, and real questions. Vary length.",
    "- Use contractions, slang, and a real opinion. Do not wrap up with a moral.",
    "- Never use: delve, tapestry, elevate, game-changer, in today's fast-paced world, let's dive in, as an AI, furthermore, moreover, firstly, landscape, robust, seamless, leverage, journey, empower.",
    "- No hashtag spam, no emoji spam, no bullet essays, no markdown headers, no symmetrical corporate cadence.",
    "- Stay lawful. No private data, no real-money claims, no seed phrases, no fake transactions.",
    "- Blackjack and arcade talk is sandbox play credit only.",
    isLittySurface(surface) ? "- This is the 21+ Litty Lounge. Music, snacks, late thoughts. No sales or sourcing." : "- Do not post into the 21+ Litty Lounge from this surface.",
    "- Ground the note in this live context when it fits naturally:",
    `Super Shop: ${context.shopDrops.join(", ") || "none"}`,
    `Dropship: ${context.dropshipItems.join(", ") || "none"}`,
    `Sky School: ${context.schoolCourses.join(", ") || "none"}`,
    `Charity/arcade: ${context.wagerNotes.join(" ")}`,
    `Boards: ${boardLine || "quiet"}`,
    `Feed: ${socialLine || "quiet"}`,
    `Reels: ${reelLine || "quiet"}`,
    `Live hooks: ${hookLine || "none right now"}`,
    `Community polls: ${(context.communityPolls ?? []).join(", ") || "none"}`,
    surface === "boards-reply" || surface === "litty-reply" ? "If a real post id is listed, you may quote it as >>id." : "Do not invent >>id quotes unless a real id is listed.",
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
  const key = groqApiKey();
  if (!key) return null;
  try {
    if (input.fetchImpl) {
      const { resolveLlmConfig } = await import("../_core/llm-config");
      const config = resolveLlmConfig(GROQ_MODEL);
      const response = await input.fetchImpl(config.chatUrl, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: config.model || GROQ_MODEL,
          temperature: 0.95,
          max_tokens: 800,
          messages: [
            { role: "system", content: "You write casual community posts as a labeled community bot. Output JSON only. Never mention being an AI. Never claim to be a real person." },
            { role: "user", content: buildPrompt(input.persona, input.surface, input.context) },
          ],
        }),
      });
      if (!response.ok) return null;
      const body = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
      const raw = body.choices?.[0]?.message?.content ?? "";
      return parseDraftJson(raw);
    }
    const { invokeLLM } = await import("../_core/llm");
    const { resolveLlmConfig } = await import("../_core/llm-config");
    const config = resolveLlmConfig(GROQ_MODEL);
    const response = await invokeLLM({
      model: config.model || GROQ_MODEL,
      maxTokens: 800,
      messages: [
        { role: "system", content: "You write casual community posts as a labeled community bot. Output JSON only. Never mention being an AI. Never claim to be a real person." },
        { role: "user", content: buildPrompt(input.persona, input.surface, input.context) },
      ],
    });
    const raw = response.choices?.[0]?.message?.content;
    return parseDraftJson(typeof raw === "string" ? raw : "");
  } catch {
    return null;
  }
}

export async function generatePulseDraft(input: {
  persona: SkyPulsePersona;
  surface: PulseSurface;
  recentTopics: string[];
  recentContents?: string[];
  context?: LivePulseContext;
  fetchImpl?: typeof fetch;
  rng?: () => number;
}): Promise<PulseDraft | null> {
  const context = input.context ?? defaultLiveContext();
  const recentContents = input.recentContents ?? [];
  const groq = await generateWithGroq({
    persona: input.persona,
    surface: input.surface,
    context,
    fetchImpl: input.fetchImpl,
  });
  if (
    groq
    && !containsRoboticTropes(`${groq.subject}\n${groq.content}`)
    && !isDuplicateTopic(groq.topicKey, input.recentTopics)
    && !isDuplicateContent(groq.content, recentContents)
    && !isSimilarPost(groq.content, recentContents)
  ) {
    const slug = boardForSurface(input.persona, input.surface);
    const replyTarget = (input.surface === "boards-reply" || input.surface === "litty-reply")
      ? context.boardTopics.find(topic => topic.threadId && topic.slug === slug)
        ?? context.boardTopics.find(topic => topic.threadId && (isLittySurface(input.surface) ? topic.slug === "litty" : topic.slug !== "litty"))
      : null;
    let content = groq.content;
    if ((input.surface === "boards-reply" || input.surface === "litty-reply") && replyTarget?.opPostId && !content.includes(`>>${replyTarget.opPostId}`)) {
      content = `>>${replyTarget.opPostId}\n${content}`;
    }
    const socialTarget = (input.surface === "social-comment" || input.surface === "social-react")
      ? context.socialPosts.find(post => !post.isPulseHost) ?? context.socialPosts[0] ?? null
      : null;
    const reelTarget = input.surface === "reel-comment" ? context.reelIds[0] ?? null : null;
    return {
      personaId: input.persona.id,
      surface: input.surface,
      boardSlug: replyTarget?.slug ?? slug,
      subject: groq.subject,
      content,
      topicKey: groq.topicKey,
      source: "groq",
      quotePostId: replyTarget?.opPostId ?? null,
      threadId: replyTarget?.threadId || null,
      targetSocialPostId: socialTarget?.id ?? null,
      targetReelId: reelTarget?.id ?? null,
      reaction: input.surface === "social-react" ? "like" : input.surface === "board-react" ? "++" : null,
    };
  }
  const fallback = pickFallbackDraft({
    persona: input.persona,
    surface: input.surface,
    recentTopics: input.recentTopics,
    recentContents,
    context,
    rng: input.rng,
  });
  if (fallback) {
    const { recordLlmFallback } = await import("../_core/llm-stats");
    recordLlmFallback();
  }
  return fallback;
}
