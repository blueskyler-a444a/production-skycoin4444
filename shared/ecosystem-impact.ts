export const CHARITY_CAUSES = [
  { id: "clean-water", name: "Clean Water", summary: "Community wells, filtration, and hygiene kits.", goalPoints: 5000 },
  { id: "education", name: "Education Access", summary: "Books, connectivity, and language learning support.", goalPoints: 5000 },
  { id: "hunger-relief", name: "Hunger Relief", summary: "Community meals and staple food support.", goalPoints: 4000 },
  { id: "community", name: "Community Mutual Aid", summary: "Local mutual-aid desks and disaster readiness.", goalPoints: 4000 },
] as const;

export type CharityCauseId = (typeof CHARITY_CAUSES)[number]["id"];

export const LANGUAGE_PAIRS = [
  { id: "en-es", label: "EN ↔ ES", native: "en", target: "es", targetName: "Spanish" },
  { id: "en-jp", label: "EN ↔ JP", native: "en", target: "ja", targetName: "Japanese" },
  { id: "en-fr", label: "EN ↔ FR", native: "en", target: "fr", targetName: "French" },
  { id: "en-de", label: "EN ↔ DE", native: "en", target: "de", targetName: "German" },
  { id: "en-ar", label: "EN ↔ AR", native: "en", target: "ar", targetName: "Arabic" },
] as const;

export type LanguagePairId = (typeof LANGUAGE_PAIRS)[number]["id"];

export const LANGUAGE_PROMPTS: Record<LanguagePairId, { prompt: string; phrase: string; gloss: string }[]> = {
  "en-es": [
    { prompt: "Greet a new partner and ask how their day is going.", phrase: "Hola, ¿cómo estás hoy?", gloss: "Hello, how are you today?" },
    { prompt: "Ask for a slower explanation.", phrase: "¿Puedes hablar más despacio, por favor?", gloss: "Can you speak more slowly, please?" },
    { prompt: "Offer to switch languages.", phrase: "Podemos practicar inglés y español.", gloss: "We can practice English and Spanish." },
  ],
  "en-jp": [
    { prompt: "Greet a partner politely.", phrase: "こんにちは。よろしくお願いします。", gloss: "Hello. I look forward to practicing with you." },
    { prompt: "Ask them to repeat.", phrase: "もう一度言ってもらえますか？", gloss: "Could you say that again?" },
    { prompt: "Thank them for the session.", phrase: "練習してくれてありがとう。", gloss: "Thank you for practicing with me." },
  ],
  "en-fr": [
    { prompt: "Introduce yourself.", phrase: "Bonjour, je m'appelle Alex.", gloss: "Hello, my name is Alex." },
    { prompt: "Ask about hobbies.", phrase: "Qu'est-ce que tu aimes faire le week-end ?", gloss: "What do you like to do on weekends?" },
    { prompt: "Ask for a correction.", phrase: "Peux-tu corriger ma phrase ?", gloss: "Can you correct my sentence?" },
  ],
  "en-de": [
    { prompt: "Start a practice session.", phrase: "Hallo, lass uns zusammen üben.", gloss: "Hello, let's practice together." },
    { prompt: "Ask for meaning.", phrase: "Was bedeutet dieses Wort?", gloss: "What does this word mean?" },
    { prompt: "Close politely.", phrase: "Danke für das Gespräch.", gloss: "Thank you for the conversation." },
  ],
  "en-ar": [
    { prompt: "Greet a partner.", phrase: "مرحبا، كيف حالك؟", gloss: "Hello, how are you?" },
    { prompt: "Ask them to write the phrase.", phrase: "هل يمكنك كتابة العبارة؟", gloss: "Can you write the phrase?" },
    { prompt: "Thank them.", phrase: "شكرا على المساعدة.", gloss: "Thank you for the help." },
  ],
};

export const LANGUAGE_ROOMS = [
  { id: "room-es-cafe", pair: "en-es" as LanguagePairId, title: "Café conversation", level: "A2-B1", seats: 4 },
  { id: "room-jp-intro", pair: "en-jp" as LanguagePairId, title: "Introductions desk", level: "A1-A2", seats: 3 },
  { id: "room-fr-culture", pair: "en-fr" as LanguagePairId, title: "Culture hour", level: "B1", seats: 5 },
  { id: "room-de-work", pair: "en-de" as LanguagePairId, title: "Workplace phrases", level: "B1-B2", seats: 4 },
  { id: "room-ar-travel", pair: "en-ar" as LanguagePairId, title: "Travel Arabic", level: "A2", seats: 4 },
];

export const IMPACT_GAMES = [
  { id: "crypto-quiz", title: "Crypto Quiz Blitz", href: "/games/crypto-quiz", summary: "Answer security and protocol questions.", milestone: 7 },
  { id: "token-tap", title: "Token Tap Frenzy", href: "/games/token-tap", summary: "Tap to charge a 30-second impact meter.", milestone: 80 },
  { id: "block-builder", title: "Block Builder", href: "/games/block-builder", summary: "Stack blocks without dropping the tower.", milestone: 12 },
  { id: "signal-match", title: "Signal Match", href: "/games/signal-match", summary: "Match privacy glyphs before the timer ends.", milestone: 8 },
] as const;

export function pointsFromGameScore(gameId: string, score: number): number {
  const game = IMPACT_GAMES.find((item) => item.id === gameId);
  if (!game || score <= 0) return 0;
  const base = Math.max(1, Math.floor(score / 2));
  return score >= game.milestone ? base + 5 : base;
}

export function isCharityCauseId(value: string): value is CharityCauseId {
  return CHARITY_CAUSES.some((cause) => cause.id === value);
}

export function isLanguagePairId(value: string): value is LanguagePairId {
  return LANGUAGE_PAIRS.some((pair) => pair.id === value);
}

const SAFE_VIDEO_HOSTS = [
  "youtube.com",
  "www.youtube.com",
  "youtu.be",
  "vimeo.com",
  "player.vimeo.com",
];

export function validateVideoSubmission(input: {
  title: string;
  description?: string;
  category?: string;
  videoUrl: string;
  thumbnailUrl?: string;
}): { ok: true } | { ok: false; error: string } {
  const title = input.title.trim();
  if (title.length < 3 || title.length > 120) return { ok: false, error: "Title must be 3–120 characters." };
  if ((input.description ?? "").length > 2000) return { ok: false, error: "Description is too long." };
  if ((input.category ?? "").length > 40) return { ok: false, error: "Category is too long." };

  let parsed: URL;
  try {
    parsed = new URL(input.videoUrl);
  } catch {
    return { ok: false, error: "Video URL must be a valid HTTPS URL." };
  }
  if (parsed.protocol !== "https:") return { ok: false, error: "Video URL must use HTTPS." };
  const host = parsed.hostname.toLowerCase();
  const allowedHost = SAFE_VIDEO_HOSTS.includes(host) || host.endsWith(".skycoin4444.com");
  const allowedFile = /\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname);
  if (!allowedHost && !allowedFile) {
    return { ok: false, error: "Use an HTTPS MP4/WebM URL or a supported video host." };
  }
  if (input.thumbnailUrl) {
    try {
      const thumb = new URL(input.thumbnailUrl);
      if (thumb.protocol !== "https:") return { ok: false, error: "Thumbnail URL must use HTTPS." };
    } catch {
      return { ok: false, error: "Thumbnail URL must be a valid HTTPS URL." };
    }
  }
  return { ok: true };
}

export function languageTutorFallback(pair: LanguagePairId, message: string): string {
  const cards = LANGUAGE_PROMPTS[pair];
  const sample = cards[0];
  return [
    "HOPE AI tutor is offline because no LLM key is configured.",
    `Practice pair: ${pair.toUpperCase()}.`,
    `Try this phrase: ${sample.phrase} (${sample.gloss})`,
    message.trim() ? `You wrote: ${message.trim().slice(0, 180)}` : "Send a sentence to practice.",
  ].join(" ");
}
