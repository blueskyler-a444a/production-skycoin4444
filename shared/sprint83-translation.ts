export const TRANSLATE_LOCALES = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "es", name: "Spanish", nativeName: "Español" },
  { code: "fr", name: "French", nativeName: "Français" },
  { code: "ja", name: "Japanese", nativeName: "日本語" },
  { code: "ko", name: "Korean", nativeName: "한국어" },
  { code: "pt", name: "Portuguese", nativeName: "Português" },
  { code: "de", name: "German", nativeName: "Deutsch" },
  { code: "ar", name: "Arabic", nativeName: "العربية" },
] as const;

export type TranslateLocale = (typeof TRANSLATE_LOCALES)[number]["code"];

export const TRANSLATE_DISCLAIMER =
  "Inline translation is an aid, not a certified human translation. Cached results are keyed by content hash and target language.";

const FALLBACK_PREFIX: Record<TranslateLocale, string> = {
  en: "",
  es: "[ES] ",
  fr: "[FR] ",
  ja: "[JA] ",
  ko: "[KO] ",
  pt: "[PT] ",
  de: "[DE] ",
  ar: "[AR] ",
};

const PHRASEBOOK: Record<string, Partial<Record<TranslateLocale, string>>> = {
  hello: { es: "hola", fr: "bonjour", ja: "こんにちは", ko: "안녕하세요", pt: "olá", de: "hallo", ar: "مرحبا", en: "hello" },
  thanks: { es: "gracias", fr: "merci", ja: "ありがとう", ko: "감사합니다", pt: "obrigado", de: "danke", ar: "شكرا", en: "thanks" },
  "thank you": { es: "gracias", fr: "merci", ja: "ありがとうございます", ko: "감사합니다", pt: "obrigado", de: "danke", ar: "شكرا لك", en: "thank you" },
};

export function isTranslateLocale(value: string | null | undefined): value is TranslateLocale {
  return TRANSLATE_LOCALES.some((locale) => locale.code === value);
}

export function normalizeTranslateLocale(value: string | null | undefined): TranslateLocale | null {
  if (!value) return null;
  const lowered = value.trim().toLowerCase();
  const aliases: Record<string, TranslateLocale> = {
    english: "en",
    spanish: "es",
    french: "fr",
    japanese: "ja",
    korean: "ko",
    portuguese: "pt",
    german: "de",
    arabic: "ar",
  };
  if (isTranslateLocale(lowered)) return lowered;
  return aliases[lowered] ?? null;
}

export function translationCacheKey(contentHash: string, targetLanguage: TranslateLocale) {
  return `${contentHash}:${targetLanguage}`;
}

export function deterministicTranslateFallback(text: string, targetLanguage: TranslateLocale): string {
  const trimmed = text.trim();
  if (!trimmed) return trimmed;
  if (targetLanguage === "en") return trimmed;
  const mapped = PHRASEBOOK[trimmed.toLowerCase()]?.[targetLanguage];
  if (mapped) return mapped;
  return `${FALLBACK_PREFIX[targetLanguage]}${trimmed}`;
}

export async function hashTranslationContent(text: string): Promise<string> {
  const normalized = text.trim().replace(/\s+/g, " ");
  const bytes = new TextEncoder().encode(normalized);
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  const { createHash } = await import("node:crypto");
  return createHash("sha256").update(normalized).digest("hex");
}
