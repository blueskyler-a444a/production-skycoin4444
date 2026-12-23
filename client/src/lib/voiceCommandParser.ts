/**
 * Fuzzy / tolerant speech command parser for hands-free navigation.
 * Tolerates slurred, slow, quiet, or synthesized TTS transcripts.
 */

export type VoiceCommandKind =
  | "navigate"
  | "dating-focus"
  | "dating-prepare"
  | "dating-confirm"
  | "gaming-bet"
  | "gaming-play"
  | "gaming-action"
  | "hawking"
  | "track-eyes"
  | "scroll"
  | "history"
  | "help"
  | "easter-egg"
  | "unknown";

export type DatingPrepareKind = "tip" | "spoil" | "raffle";
export type GamingPlayKind = "roll" | "spin" | "flip" | "play";
export type GamingActionKind = "cash-out" | "switch-game" | "check-balance" | "claim-bonus";
export type HawkingToggle = "hawking" | "switch" | "accessibility";
export type ScrollTarget = "up" | "down" | "top" | "bottom";

export interface ParsedVoiceCommand {
  kind: VoiceCommandKind;
  raw: string;
  normalized: string;
  label: string;
  route?: string;
  focus?: "raffle" | "spoil" | "tip";
  datingKind?: DatingPrepareKind;
  amount?: number;
  playKind?: GamingPlayKind;
  gamingAction?: GamingActionKind;
  hawking?: HawkingToggle;
  trackEyes?: boolean;
  scroll?: ScrollTarget;
  eggKey?: "kids" | "kaylee";
}

const FILLER_WORDS = new Set([
  "um", "uh", "er", "ah", "hmm", "like", "please", "hey", "ok", "okay",
  "so", "just", "well", "you", "know",
]);

const ONES: Record<string, number> = {
  zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19,
};

const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90,
};

const PHONETIC_ALIASES: Record<string, string> = {
  dayting: "dating",
  dateing: "dating",
  datin: "dating",
  spoyl: "spoil",
  spoyle: "spoil",
  spoill: "spoil",
  rafle: "raffle",
  raffel: "raffle",
  rafful: "raffle",
  hawkin: "hawking",
  hocking: "hawking",
  hawkings: "hawking",
  gameing: "gaming",
  gamin: "gaming",
  charitee: "charity",
  charaty: "charity",
  mesages: "messages",
  messeges: "messages",
  dashbord: "dashboard",
  dashbaord: "dashboard",
  ecomomy: "economy",
  econemy: "economy",
  schol: "school",
  scool: "school",
  eyeys: "eyes",
  eyess: "eyes",
  eye: "eye",
};

const NAV_ROUTES: Array<{ phrases: string[]; route: string; label: string }> = [
  { phrases: ["dating", "open dating", "go to dating", "spoil", "try spoil", "buy date", "date raffle", "charity date"], route: "/dating", label: "Dating & Spoil" },
  { phrases: ["messages", "calls", "messages and calls", "open messages", "go to messages"], route: "/messages", label: "Messages & Calls" },
  { phrases: ["litty", "go to litty", "open litty", "boards litty", "smokers lounge", "smoker lounge", "litty lounge"], route: "/boards/litty", label: "Litty Lounge" },
  { phrases: ["boards", "open boards", "go to boards"], route: "/boards", label: "Boards" },
  { phrases: ["gaming", "go to gaming", "open gaming", "gamble for charity", "charity gaming"], route: "/gaming", label: "Gaming for Charity" },
  { phrases: ["shop", "super shop", "go to shop", "open shop", "marketplace"], route: "/shop", label: "Super Shop" },
  { phrases: ["token store", "go to token store", "open token store"], route: "/token-store", label: "Token Store" },
  { phrases: ["social", "go to social", "open social", "feed"], route: "/social", label: "Social" },
  { phrases: ["live", "go to live", "open live"], route: "/live", label: "Live" },
  { phrases: ["hope ai", "hope", "go to hope ai", "open hope"], route: "/hope-ai", label: "HOPE AI" },
  { phrases: ["school", "sky school", "go to school", "open school"], route: "/school", label: "Sky School" },
  { phrases: ["economy", "go to economy", "open economy"], route: "/economy", label: "Economy" },
  { phrases: ["charity", "go to charity", "open charity"], route: "/charity", label: "Charity" },
  { phrases: ["dashboard", "go to dashboard", "open dashboard"], route: "/dashboard", label: "Dashboard" },
  { phrases: ["home", "go home", "go to home"], route: "/", label: "Home" },
];

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let last = i - 1;
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const next = a[i - 1] === b[j - 1] ? last : Math.min(last, prev[j], prev[j - 1]) + 1;
      last = prev[j];
      prev[j] = next;
    }
  }
  return prev[b.length];
}

export function fuzzyEquals(input: string, target: string, maxDistance?: number): boolean {
  if (input === target) return true;
  const limit = maxDistance ?? (target.length <= 4 ? 1 : 2);
  return levenshtein(input, target) <= limit;
}

export function parseNumberWords(text: string): number | null {
  const tokens = text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;
  if (tokens.length === 1 && /^\d+$/.test(tokens[0])) return Number(tokens[0]);

  let total = 0;
  let current = 0;
  let sawWord = false;
  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      current += Number(token);
      sawWord = true;
      continue;
    }
    if (token in ONES) {
      current += ONES[token];
      sawWord = true;
      continue;
    }
    if (token in TENS) {
      current += TENS[token];
      sawWord = true;
      continue;
    }
    if (token === "hundred") {
      current = (current || 1) * 100;
      sawWord = true;
      continue;
    }
    if (token === "thousand") {
      total += (current || 1) * 1000;
      current = 0;
      sawWord = true;
      continue;
    }
    return sawWord ? total + current : null;
  }
  return sawWord ? total + current : null;
}

export function normalizeTranscript(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const tokens = cleaned.split(" ").filter(Boolean).map((token) => PHONETIC_ALIASES[token] ?? token);
  const withoutFillers = tokens.filter((token, index) => {
    if (!FILLER_WORDS.has(token)) return true;
    return index === 0 && (token === "go" || token === "open");
  });
  return withoutFillers.join(" ").replace(/\s+/g, " ").trim();
}

function extractAmount(normalized: string): number | undefined {
  const digit = normalized.match(/\b(\d{1,6})\b/);
  if (digit) return Number(digit[1]);
  const wordMatch = normalized.match(
    /\b((?:zero|oh|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|\d+)(?:\s+(?:zero|oh|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|\d+))*)\b/,
  );
  if (!wordMatch) return undefined;
  return parseNumberWords(wordMatch[1]) ?? undefined;
}

function includesFuzzy(normalized: string, phrase: string): boolean {
  if (normalized === phrase || normalized.includes(phrase)) return true;
  const words = normalized.split(" ");
  const phraseWords = phrase.split(" ");
  if (phraseWords.length === 1) {
    return words.some((word) => fuzzyEquals(word, phrase));
  }
  if (words.length < phraseWords.length) {
    return fuzzyEquals(normalized.replace(/\s/g, ""), phrase.replace(/\s/g, ""), 2);
  }
  for (let i = 0; i <= words.length - phraseWords.length; i++) {
    const slice = words.slice(i, i + phraseWords.length).join(" ");
    if (fuzzyEquals(slice, phrase, 2)) return true;
  }
  return false;
}

function matchNav(normalized: string): { route: string; label: string; focus?: ParsedVoiceCommand["focus"] } | null {
  const datingFocus =
    includesFuzzy(normalized, "spoil") ||
    includesFuzzy(normalized, "try spoil") ||
    includesFuzzy(normalized, "buy date") ||
    includesFuzzy(normalized, "date raffle") ||
    includesFuzzy(normalized, "charity date");

  for (const entry of NAV_ROUTES) {
    for (const phrase of entry.phrases) {
      if (includesFuzzy(normalized, phrase) || normalized === phrase) {
        if (entry.route === "/dating") {
          const focus = includesFuzzy(normalized, "spoil") || includesFuzzy(normalized, "try spoil")
            ? "spoil"
            : datingFocus
              ? "raffle"
              : undefined;
          return { route: entry.route, label: entry.label, focus };
        }
        return { route: entry.route, label: entry.label };
      }
    }
  }

  const goTo = normalized.match(/^(?:go to|open|show)\s+(.+)$/);
  if (goTo) {
    const dest = goTo[1];
    for (const entry of NAV_ROUTES) {
      if (entry.phrases.some((phrase) => fuzzyEquals(dest, phrase, 2) || dest.includes(phrase))) {
        return { route: entry.route, label: entry.label };
      }
    }
  }
  return null;
}

export function parseVoiceCommand(raw: string): ParsedVoiceCommand {
  const normalized = normalizeTranscript(raw);
  const base = { raw, normalized };

  if (!normalized) {
    return { ...base, kind: "unknown", label: "Unrecognized" };
  }

  if (normalized === "for my kids" || normalized.includes("for my kids") || normalized === "4444 kids" || normalized === "4444kids") {
    return { ...base, kind: "easter-egg", eggKey: "kids", label: "Open kids Easter egg" };
  }
  if (normalized === "for kaylee" || normalized.includes("for kaylee") || normalized === "kaylee" || normalized === "kaylee4444") {
    return { ...base, kind: "easter-egg", eggKey: "kaylee", label: "Open Kaylee Easter egg" };
  }

  if (
    includesFuzzy(normalized, "what can i say") ||
    includesFuzzy(normalized, "help") ||
    normalized === "commands"
  ) {
    return { ...base, kind: "help", label: "Help" };
  }

  const trackEyesOff =
    normalized.includes("stop tracking eyes") ||
    normalized.includes("track eyes off") ||
    normalized.includes("eye tracking off") ||
    normalized === "eyes off" ||
    normalized.endsWith(" eyes off");
  if (trackEyesOff) {
    return { ...base, kind: "track-eyes", trackEyes: false, label: "Track Eyes off" };
  }

  const trackEyesOn =
    normalized === "track eyes" ||
    normalized.includes("track eyes") ||
    normalized.includes("eye tracking on") ||
    normalized.includes("start tracking eyes") ||
    normalized.includes("start track eyes") ||
    fuzzyEquals(normalized, "track eyes", 2);
  if (trackEyesOn) {
    return { ...base, kind: "track-eyes", trackEyes: true, label: "Track Eyes on" };
  }

  if (
    includesFuzzy(normalized, "hawking mode") ||
    includesFuzzy(normalized, "hawking") ||
    includesFuzzy(normalized, "switch mode") ||
    includesFuzzy(normalized, "accessibility mode")
  ) {
    const hawking: HawkingToggle = includesFuzzy(normalized, "switch")
      ? "switch"
      : includesFuzzy(normalized, "accessibility")
        ? "accessibility"
        : "hawking";
    return { ...base, kind: "hawking", hawking, label: "Hawking accessibility mode" };
  }

  if (includesFuzzy(normalized, "confirm") || includesFuzzy(normalized, "send it") || normalized === "yes send") {
    return { ...base, kind: "dating-confirm", label: "Confirm pending action" };
  }

  const amount = extractAmount(normalized);
  const datingSpend =
    includesFuzzy(normalized, "send girl") ||
    includesFuzzy(normalized, "tip") ||
    includesFuzzy(normalized, "spoil") ||
    includesFuzzy(normalized, "super gift") ||
    includesFuzzy(normalized, "send");

  if (datingSpend && (amount !== undefined || includesFuzzy(normalized, "tip 500") || includesFuzzy(normalized, "send 500"))) {
    const datingKind: DatingPrepareKind =
      includesFuzzy(normalized, "spoil") || includesFuzzy(normalized, "super gift")
        ? "spoil"
        : includesFuzzy(normalized, "raffle") || includesFuzzy(normalized, "date")
          ? "raffle"
          : "tip";
    return {
      ...base,
      kind: "dating-prepare",
      datingKind,
      amount: amount ?? 500,
      route: "/dating",
      focus: datingKind === "spoil" ? "spoil" : datingKind === "raffle" ? "raffle" : "tip",
      label: `Prepare ${datingKind} ${amount ?? 500} SKY444T`,
    };
  }

  if (
    includesFuzzy(normalized, "send girl 500") ||
    includesFuzzy(normalized, "tip 500") ||
    includesFuzzy(normalized, "spoil 500") ||
    includesFuzzy(normalized, "send 500") ||
    includesFuzzy(normalized, "super gift 500")
  ) {
    return {
      ...base,
      kind: "dating-prepare",
      datingKind: includesFuzzy(normalized, "spoil") || includesFuzzy(normalized, "super gift") ? "spoil" : "tip",
      amount: 500,
      route: "/dating",
      focus: "tip",
      label: "Prepare 500 SKY444T Charity Date / Super-Gift",
    };
  }

  const betMatch = normalized.match(/^(?:bet|wager)\s+(.+)$/) || (includesFuzzy(normalized, "bet") || includesFuzzy(normalized, "wager") ? [normalized, normalized.replace(/^(bet|wager)\s*/, "")] : null);
  if (betMatch) {
    const betAmount = extractAmount(normalized) ?? parseNumberWords(String(betMatch[1] ?? ""));
    if (betAmount && betAmount > 0) {
      return {
        ...base,
        kind: "gaming-bet",
        amount: betAmount,
        route: "/gaming",
        label: `Bet ${betAmount} SKY444T`,
      };
    }
  }

  if (includesFuzzy(normalized, "cash out") || includesFuzzy(normalized, "cashout")) {
    return { ...base, kind: "gaming-action", gamingAction: "cash-out", route: "/gaming", label: "Cash out" };
  }
  if (includesFuzzy(normalized, "switch game")) {
    return { ...base, kind: "gaming-action", gamingAction: "switch-game", route: "/gaming", label: "Switch game" };
  }
  if (includesFuzzy(normalized, "check balance") || includesFuzzy(normalized, "balance")) {
    return { ...base, kind: "gaming-action", gamingAction: "check-balance", route: "/gaming", label: "Check balance" };
  }
  if (includesFuzzy(normalized, "claim bonus")) {
    return { ...base, kind: "gaming-action", gamingAction: "claim-bonus", route: "/gaming", label: "Claim bonus" };
  }

  const tokens = normalized.split(" ");
  if (normalized === "roll" || tokens.includes("roll")) {
    return { ...base, kind: "gaming-play", playKind: "roll", route: "/gaming", label: "Roll" };
  }
  if (normalized === "spin" || tokens.includes("spin")) {
    return { ...base, kind: "gaming-play", playKind: "spin", route: "/gaming", label: "Spin" };
  }
  if (normalized === "flip" || tokens.includes("flip")) {
    return { ...base, kind: "gaming-play", playKind: "flip", route: "/gaming", label: "Flip" };
  }
  if (normalized === "play" || tokens.includes("play")) {
    return { ...base, kind: "gaming-play", playKind: "play", route: "/gaming", label: "Play" };
  }

  if (normalized === "scroll down" || normalized === "down" || normalized.includes("scroll down")) {
    return { ...base, kind: "scroll", scroll: "down", label: "Scroll down" };
  }
  if (normalized === "scroll up" || normalized.includes("scroll up")) {
    return { ...base, kind: "scroll", scroll: "up", label: "Scroll up" };
  }
  if (normalized === "top" || normalized === "go to top") {
    return { ...base, kind: "scroll", scroll: "top", label: "Top" };
  }
  if (normalized === "bottom" || normalized === "go to bottom") {
    return { ...base, kind: "scroll", scroll: "bottom", label: "Bottom" };
  }
  if (includesFuzzy(normalized, "go back") || normalized === "back") {
    return { ...base, kind: "history", label: "Go back" };
  }

  const nav = matchNav(normalized);
  if (nav) {
    if (nav.route === "/dating") {
      return {
        ...base,
        kind: "dating-focus",
        route: "/dating",
        focus: nav.focus,
        label: nav.label,
      };
    }
    return { ...base, kind: "navigate", route: nav.route, label: nav.label };
  }

  return { ...base, kind: "unknown", label: "Unrecognized" };
}

export const VOICE_HELP_LINES = [
  "Go to dating, spoil, buy date, or date raffle",
  "Send girl 500, tip 500, spoil 500 — then say confirm or send it",
  "Go to gaming, bet 5, roll, spin, flip, play, check balance",
  "Hawking mode, switch mode, accessibility mode",
  "Track Eyes to enable dwell-to-click; say stop tracking eyes or eyes off to disable",
  "Scroll down, scroll up, top, bottom, go back, help",
  "For my kids, for Kaylee",
] as const;
