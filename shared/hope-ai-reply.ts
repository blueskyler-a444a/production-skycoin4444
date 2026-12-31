import type { HopeAssistantMode } from "./hope-ai-modes";

function resolveMode(mode?: string | null): HopeAssistantMode {
  if (mode === "dating-wingman" || mode === "sky-school-tutor" || mode === "shop-stylist" || mode === "code-coach") {
    return mode;
  }
  return "companion";
}

export const HOPE_FOLLOW_UP_MAX_WORDS = 6;
export const HOPE_FOLLOW_UP_MIN = 2;
export const HOPE_FOLLOW_UP_MAX = 3;
export const HOPE_COMPANION_MAX_SENTENCES = 3;
export const HOPE_COMPANION_MAX_WORDS = 55;

/** Same robotic-trope ban list SkyPulse uses, reused so HOPE stays human. */
export const HOPE_SLOP_PATTERNS: RegExp[] = [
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
];

export const HOPE_SLOP_BAN_LIST =
  "delve, tapestry, elevate, game-changer, in today's fast-paced world, let's dive in, as an AI, as a language model, it's important to note, in conclusion, furthermore, moreover, firstly, I'd be happy to";

const FOLLOW_UP_HEADER = /^(?:follow[\s_-]*ups?|suggested replies|quick replies)\s*:?\s*$/i;

const MODE_DEFAULT_CHIPS: Record<HopeAssistantMode, string[]> = {
  companion: ["I'm good, you?", "Just hanging out", "What's up?"],
  "dating-wingman": ["Give me an opener", "Help my bio", "Date idea?"],
  "sky-school-tutor": ["Explain it simply", "Quiz me", "Give an example"],
  "shop-stylist": ["Gift ideas", "What's on sale?", "Daily carry pick"],
  "code-coach": ["Here's the error", "Smallest fix?", "Check this snippet"],
};

/**
 * Extract only provider text parts from string or multimodal content. Images,
 * files, and unknown parts are deliberately ignored by the text chat renderer.
 */
export function extractHopeTextContent(value: unknown): string | null {
  if (typeof value === "string") {
    const text = normalizeNewlines(value).slice(0, 16_000);
    return text || null;
  }
  if (!Array.isArray(value)) return null;

  const textParts: string[] = [];
  let remainingCharacters = 16_000;
  let inspectedParts = 0;

  // Provider content is untrusted: bound both the number of parts inspected
  // and the total text retained, not just the final joined string.
  for (const part of value) {
    if (inspectedParts >= 256 || remainingCharacters <= 0) break;
    inspectedParts += 1;
    if (!part || typeof part !== "object") continue;

    const candidate = part as { type?: unknown; text?: unknown };
    if (candidate.type !== "text" || typeof candidate.text !== "string") continue;

    const normalized = normalizeNewlines(candidate.text);
    if (!normalized) continue;
    const separatorLength = textParts.length > 0 ? 1 : 0;
    const available = Math.max(0, remainingCharacters - separatorLength);
    if (available <= 0) break;

    const bounded = normalized.slice(0, available);
    if (bounded) {
      textParts.push(bounded);
      remainingCharacters -= bounded.length + separatorLength;
    }
  }

  const text = textParts.join("\n");
  return text || null;
}

export function hopeWordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function isHopeSmallTalk(text: string): boolean {
  const value = text.trim().toLowerCase().replace(/[?!.,]+$/g, "");
  if (!value || value.length > 56) return false;
  return /^(hey|hi|hello|yo|sup|hiya|howdy)\b/.test(value)
    || /^(how are you|how's it going|hows it going|what's up|whats up)\b/.test(value)
    || /^(good (morning|afternoon|evening|night))\b/.test(value)
    || /\bhow are you\b/.test(value);
}

function normalizeNewlines(text: string): string {
  // eslint-disable-next-line no-control-regex -- intentional removal of unsafe provider control characters.
  return text.replace(/\r\n/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, "").replace(/[ \t]+\n/g, "\n").trim();
}

export function sanitizeHopeFollowUpChip(line: string): string {
  return normalizeNewlines(line)
    .replace(/\s+/g, " ")
    .replace(/^[-*•]+\s*/, "")
    .replace(/^\d+[.)]\s*/, "")
    .replace(/^["'`]+|["'`]+$/g, "")
    .trim();
}

function stripChipDecorations(line: string): string {
  return sanitizeHopeFollowUpChip(line);
}

function compareKey(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function containsHopeSlop(text: string): boolean {
  return HOPE_SLOP_PATTERNS.some((pattern) => pattern.test(text));
}

export function stripHopeSlop(text: string): string {
  let value = text;
  for (const pattern of HOPE_SLOP_PATTERNS) {
    value = value.replace(pattern, "");
  }
  return value.replace(/[ \t]{2,}/g, " ").replace(/\s+([,.!?])/g, "$1").trim();
}

export function softenHopeEmDashes(text: string): string {
  const matches = text.match(/—|–/g) ?? [];
  if (matches.length === 0) return text;
  if (matches.length === 1) return text.replace(/—|–/g, ", ");
  return text.replace(/\s*[—–]\s*/g, ". ").replace(/\.\s*\./g, ".");
}

export function splitHopeSentences(text: string): string[] {
  return normalizeNewlines(text)
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function isValidHopeFollowUpChip(chip: string, assistantMessage = ""): boolean {
  const cleaned = stripChipDecorations(chip);
  if (!cleaned) return false;
  const words = hopeWordCount(cleaned);
  if (words < 1 || words > HOPE_FOLLOW_UP_MAX_WORDS) return false;
  if (cleaned.length > 48) return false;
  const chipKey = compareKey(cleaned);
  const messageKey = compareKey(assistantMessage);
  if (!chipKey) return false;
  if (messageKey && chipKey === messageKey) return false;
  if (assistantMessage && cleaned.length >= 40 && assistantMessage.includes(cleaned)) return false;
  if (assistantMessage.length > 80 && cleaned.length > assistantMessage.length * 0.45) return false;
  return true;
}

export function defaultHopeFollowUps(mode?: string | null): string[] {
  return [...MODE_DEFAULT_CHIPS[resolveMode(mode)]];
}

export function finalizeHopeFollowUps(
  chips: string[],
  assistantMessage: string,
  mode?: string | null,
): string[] {
  const resolved = resolveMode(mode);
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const chip of chips) {
    const cleaned = stripChipDecorations(chip);
    if (!isValidHopeFollowUpChip(cleaned, assistantMessage)) continue;
    const key = compareKey(cleaned);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(cleaned);
    if (unique.length >= HOPE_FOLLOW_UP_MAX) break;
  }
  for (const fallback of defaultHopeFollowUps(resolved)) {
    if (unique.length >= HOPE_FOLLOW_UP_MIN) break;
    const key = compareKey(fallback);
    if (seen.has(key)) continue;
    if (!isValidHopeFollowUpChip(fallback, assistantMessage)) continue;
    seen.add(key);
    unique.push(fallback);
  }
  if (unique.length < HOPE_FOLLOW_UP_MIN) {
    for (const fallback of MODE_DEFAULT_CHIPS.companion) {
      if (unique.length >= HOPE_FOLLOW_UP_MIN) break;
      const key = compareKey(fallback);
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(fallback);
    }
  }
  return unique.slice(0, HOPE_FOLLOW_UP_MAX);
}

function extractFollowUpBlock(raw: string): { body: string; chips: string[] } {
  const lines = normalizeNewlines(raw).split("\n");
  const headerIndex = lines.findIndex((line) => FOLLOW_UP_HEADER.test(line.trim()));
  if (headerIndex === -1) return { body: raw, chips: [] };
  const chips = lines
    .slice(headerIndex + 1)
    .map(stripChipDecorations)
    .filter(Boolean);
  const body = lines.slice(0, headerIndex).join("\n").trim();
  return { body: body || raw, chips };
}

function extractTrailingShortChips(body: string): { message: string; chips: string[] } {
  const lines = normalizeNewlines(body).split("\n").map((line) => line.trim()).filter(Boolean);
  if (lines.length <= 1) return { message: body.trim(), chips: [] };

  const chips: string[] = [];
  let cut = lines.length;
  for (let i = lines.length - 1; i >= 1 && chips.length < HOPE_FOLLOW_UP_MAX; i -= 1) {
    const rawLine = lines[i] ?? "";
    const candidate = stripChipDecorations(rawLine);
    const looksLikeChip = /[?]$/.test(candidate) || /^[-*•\d]/.test(rawLine.trim());
    if (!looksLikeChip || !isValidHopeFollowUpChip(candidate, body)) break;
    chips.unshift(candidate);
    cut = i;
  }
  if (chips.length === 0 || cut === 0) return { message: body.trim(), chips: [] };
  return { message: lines.slice(0, cut).join("\n").trim(), chips };
}

export function parseHopeModelOutput(
  rawText: string,
  mode?: string | null,
): { message: string; followUpPrompts: string[] } {
  const raw = normalizeNewlines(rawText) || "I'm here. What's on your mind?";
  const blocked = extractFollowUpBlock(raw);
  const trailing = blocked.chips.length > 0
    ? { message: blocked.body, chips: blocked.chips }
    : extractTrailingShortChips(blocked.body);
  const message = trailing.message || blocked.body || raw;
  return {
    message,
    followUpPrompts: finalizeHopeFollowUps(trailing.chips, message, mode),
  };
}

function modeLengthLimits(mode: HopeAssistantMode): { sentences: number; words: number; questions: number; chars: number } {
  switch (mode) {
    case "companion":
      return { sentences: HOPE_COMPANION_MAX_SENTENCES, words: HOPE_COMPANION_MAX_WORDS, questions: 1, chars: 1600 };
    case "dating-wingman":
    case "shop-stylist":
      return { sentences: 5, words: 90, questions: 2, chars: 2600 };
    case "sky-school-tutor":
    case "code-coach":
      return { sentences: 8, words: 140, questions: 2, chars: 4000 };
    default:
      return { sentences: HOPE_COMPANION_MAX_SENTENCES, words: HOPE_COMPANION_MAX_WORDS, questions: 1, chars: 1600 };
  }
}

export function guardHopeReplyLength(text: string, mode?: string | null): string {
  const resolved = resolveMode(mode);
  const limits = modeLengthLimits(resolved);
  let value = softenHopeEmDashes(stripHopeSlop(normalizeNewlines(text)));
  if (!value) return resolved === "companion" ? "Hey, I'm here." : "I'm here. What's next?";

  const sentences = splitHopeSentences(value);
  const kept: string[] = [];
  let questions = 0;
  for (const sentence of sentences) {
    if (kept.length >= limits.sentences) break;
    const isQuestion = sentence.includes("?");
    if (isQuestion) {
      if (questions >= limits.questions) continue;
      questions += 1;
    }
    kept.push(sentence);
  }
  value = (kept.length > 0 ? kept.join(" ") : sentences[0] || value).trim();

  const words = value.split(/\s+/).filter(Boolean);
  if (words.length > limits.words) {
    value = words.slice(0, limits.words).join(" ").replace(/[,:;]+$/g, "");
    if (!/[.!?]$/.test(value)) value += ".";
  }
  if (value.length > limits.chars) {
    const clipped = value.slice(0, limits.chars - 1);
    const boundary = clipped.lastIndexOf(" ");
    const body = boundary >= Math.floor(limits.chars * 0.7)
      ? clipped.slice(0, boundary).trimEnd()
      : clipped.trimEnd();
    value = body + "…";
  }
  return value.trim();
}

export function polishHopeReply(
  rawText: string,
  mode?: string | null,
): { message: string; followUpPrompts: string[] } {
  const parsed = parseHopeModelOutput(rawText, mode);
  const message = guardHopeReplyLength(parsed.message, mode);
  return {
    message,
    followUpPrompts: finalizeHopeFollowUps(parsed.followUpPrompts, message, mode),
  };
}
