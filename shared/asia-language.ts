/**
 * Asia language exchange + AI tutor direction (simulation/planning module).
 * Honest status: no live tutors, no payments, no China market entry, no
 * rename executed. Skycoin4444 remains testnet/simulation until gated.
 */
export const ASIA_LANGUAGES = [
  { code: "zh-Hans", name: "Mandarin (Simplified)", script: "Simplified", tutorFocus: ["tones", "pinyin", "HSK-style levels", "characters"] },
  { code: "zh-Hant", name: "Mandarin (Traditional)", script: "Traditional", tutorFocus: ["tones", "zhuyin/pinyin", "characters"] },
  { code: "en", name: "English", script: "Latin", tutorFocus: ["speaking fluency", "pronunciation", "exam/work English"] },
  { code: "ja", name: "Japanese", script: "Kanji/Kana", tutorFocus: ["kana", "keigo basics", "listening"] },
  { code: "ko", name: "Korean", script: "Hangul", tutorFocus: ["hangul", "speech levels", "listening"] },
  { code: "vi", name: "Vietnamese", script: "Latin", tutorFocus: ["tones", "pronunciation"] },
  { code: "th", name: "Thai", script: "Thai", tutorFocus: ["tones", "script"] },
] as const;

export type AsiaLanguageCode = (typeof ASIA_LANGUAGES)[number]["code"];

export interface ExchangeProfile {
  pseudonym: string;
  native: AsiaLanguageCode;
  learning: AsiaLanguageCode;
  level: "beginner" | "intermediate" | "advanced";
  interests: string[];
  /** Minutes of practice offered in the partner language per session. */
  offerMinutes: number;
  /** Minutes wanted in the learning language per session. */
  wantMinutes: number;
}

/** 50/50 fairness: a match is balanced when offer/want ratios mirror. */
export function exchangeBalance(a: ExchangeProfile, b: ExchangeProfile): number {
  if (a.native !== b.learning || b.native !== a.learning) return 0;
  const totalA = a.offerMinutes + a.wantMinutes;
  const totalB = b.offerMinutes + b.wantMinutes;
  if (totalA <= 0 || totalB <= 0) return 0;
  const shareA = a.offerMinutes / totalA; // time A speaks native (B practices)
  const shareB = b.offerMinutes / totalB;
  return Math.max(0, 1 - Math.abs(shareA + shareB - 1));
}

export function matchScore(a: ExchangeProfile, b: ExchangeProfile): number {
  const balance = exchangeBalance(a, b);
  if (balance === 0) return 0;
  const shared = a.interests.filter((i) => b.interests.includes(i)).length;
  const levelGap = Math.abs(["beginner","intermediate","advanced"].indexOf(a.level) - ["beginner","intermediate","advanced"].indexOf(b.level));
  return Math.round((balance * 70 + Math.min(shared, 3) * 8 + (2 - levelGap) * 3) * 10) / 10;
}

export interface TutorPlan {
  language: AsiaLanguageCode;
  level: ExchangeProfile["level"];
  dailyMinutes: number;
  focus: string[];
  guardrails: string[];
}

export function aiTutorPlan(language: AsiaLanguageCode, level: TutorPlan["level"], dailyMinutes = 15): TutorPlan {
  const lang = ASIA_LANGUAGES.find((l) => l.code === language) ?? ASIA_LANGUAGES[0];
  return {
    language,
    level,
    dailyMinutes: Math.min(Math.max(dailyMinutes, 5), 60),
    focus: [...lang.tutorFocus],
    guardrails: [
      "AI tutor is disclosed as AI, never impersonates a human teacher",
      "No guaranteed exam scores, fluency timelines, or admissions outcomes",
      "Voice/pronunciation data only with explicit consent; deletable",
      "Minors: parent controls, no public profiles, no private adult contact",
      "No payments or tutor payouts until legal/tax/consumer review",
    ],
  };
}

/** Name-replacement research: candidates only, nothing cleared or executed. */
export const NAME_CANDIDATES = [
  { name: "SkyLingua", angle: "Keeps Sky equity, lingua = language; extensible beyond Asia", risks: ["generic lingua root", "trademark/domain unchecked"] },
  { name: "HOPE Talk", angle: "HOPE AI front door, conversation-first", risks: ["talk is generic", "HOPE marks unchecked"] },
  { name: "SkyBridge Asia", angle: "Bridge between Fayetteville/NWA and Asia", risks: ["long", "Asia limits global expansion"] },
  { name: "Lingua4444", angle: "Keeps 4444 signature", risks: ["numbers hurt radio test", "crypto association remains"] },
  { name: "Keep Skycoin4444", angle: "No rename cost; language as a room (SkySchool/SkyChat)", risks: ["coin implies crypto-first to educators/parents"] },
] as const;

export const NAME_RESEARCH_GATES = [
  "Owner approval before any rename, domain purchase, or filing",
  "Trademark pre-screen: USPTO, WIPO Global Brand Database, CNIPA/EUIPO as relevant (classes 9/41/42)",
  "Native-speaker meaning/pronunciation check: Mandarin (Simplified/Traditional), Japanese, Korean, Vietnamese, Thai",
  "Domain + app-store + social handle check recorded with timestamp; availability is not clearance",
  "No outcome promises in the name (no guaranteed scores/fluency)",
] as const;

export const ASIA_MARKET_GATES = [
  "China entry is a legal/regulatory project (PIPL/Data Security/Cybersecurity, education rules), not a launch toggle",
  "Start with diaspora + US learners of Mandarin and Asian languages; partner-led, consent-first",
  "Simplified vs Traditional script support from day one; Taiwan/Hong Kong/mainland availability differ",
  "Testnet/simulation credits only; no token sale, yield, or returns marketing in any market",
] as const;

export function asiaLanguageAudit(): string[] {
  const errors: string[] = [];
  if (!ASIA_LANGUAGES.some((l) => l.code === "zh-Hans")) errors.push("missing zh-Hans");
  if (!ASIA_LANGUAGES.some((l) => l.code === "zh-Hant")) errors.push("missing zh-Hant");
  if (NAME_CANDIDATES.length < 3) errors.push("name candidates too few");
  if (!NAME_RESEARCH_GATES.some((g) => g.includes("Owner approval"))) errors.push("rename gate missing");
  return errors;
}
