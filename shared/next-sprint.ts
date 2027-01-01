/**
 * Next-sprint polish logic: first-impression guardrails for home + /living,
 * Wave 1 screen states, and founding-user panel state.
 *
 * Pure logic, simulation/testnet only. No gambling CTAs, no personal data
 * storage, no payments/custody/minting/mainnet, no pumping or fake
 * engagement. The founding panel validates locally/server-side and stores
 * nothing until staging + counsel-reviewed terms/privacy exist.
 */
import { validateWaitlistEntry } from "./founding-users";

export const NEXT_SPRINT_GUARDRAILS = {
  simulationOnly: true,
  testnetOnly: true,
  gamblingCtas: false,
  collectsPersonalData: false,
  payments: false,
  custody: false,
  minting: false,
  mainnet: false,
  pumping: false,
  fakeEngagement: false,
  promisedReturns: false,
} as const;

export type HomeCta = {
  href: string;
  label: string;
  testId: string;
  minTouchTargetPx: number;
};

/** Primary home CTAs. Skill/community/learning first — never gambling. */
export const HOME_PRIMARY_CTAS: HomeCta[] = [
  { href: "/signup", label: "Sign Up", testId: "home-signup-cta", minTouchTargetPx: 44 },
  { href: "/living", label: "Start the living launch", testId: "home-living-cta", minTouchTargetPx: 44 },
  { href: "/explore", label: "Explore", testId: "home-explore-cta", minTouchTargetPx: 44 },
];

export const HOME_QUICK_PILLS: HomeCta[] = [
  { href: "/living", label: "Living launch", testId: "pill-living", minTouchTargetPx: 44 },
  { href: "/arcade", label: "Arcade", testId: "pill-arcade", minTouchTargetPx: 44 },
  { href: "/shop", label: "Super Shop", testId: "pill-shop", minTouchTargetPx: 44 },
  { href: "/school", label: "Sky School", testId: "pill-school", minTouchTargetPx: 44 },
  { href: "/ai", label: "HOPE AI", testId: "pill-hope", minTouchTargetPx: 44 },
  { href: "/charity", label: "Charity", testId: "pill-charity", minTouchTargetPx: 44 },
];

const GAMBLING_TERMS = [
  "blackjack", "casino", "slots", "roulette", "poker for money",
  "bet now", "wager", "jackpot", "loot box",
];
const HYPE_TERMS = ["guaranteed returns", "moon", "100x", "get rich", "risk-free profit"];

/** Audit first-impression copy/CTAs. Returns issues; empty means clean. */
export function auditFirstImpression(input: {
  ctas: HomeCta[];
  headline: string;
  statusLine: string;
}): string[] {
  const issues: string[] = [];
  const text = [input.headline, input.statusLine, ...input.ctas.map((c) => `${c.label} ${c.href}`)]
    .join(" ")
    .toLowerCase();
  for (const term of GAMBLING_TERMS) {
    if (text.includes(term)) issues.push(`gambling term in first impression: ${term}`);
  }
  for (const term of HYPE_TERMS) {
    if (text.includes(term)) issues.push(`hype term in first impression: ${term}`);
  }
  if (!/testnet|simulation/.test(input.statusLine.toLowerCase())) {
    issues.push("status line must label testnet/simulation honestly");
  }
  if (!/no (mainnet|promised|market price)/.test(input.statusLine.toLowerCase())) {
    issues.push("status line must state no mainnet/promised returns/market price");
  }
  for (const cta of input.ctas) {
    if (cta.minTouchTargetPx < 44) issues.push(`touch target under 44px: ${cta.testId}`);
    if (!cta.href.startsWith("/")) issues.push(`cta href must be internal: ${cta.testId}`);
    if (!cta.label.trim()) issues.push(`cta label empty: ${cta.testId}`);
  }
  const ids = input.ctas.map((c) => c.testId);
  if (new Set(ids).size !== ids.length) issues.push("duplicate cta testIds");
  return issues;
}

export type Wave1ScreenState = "loading" | "error" | "empty" | "ready";

/** One honest state per Wave 1 room, with screen-reader friendly copy. */
export function wave1ScreenState(input: {
  isLoading: boolean;
  isError: boolean;
  ledgerEntries: number;
  entitlements: number;
}): { state: Wave1ScreenState; message: string; ariaLive: "polite" | "assertive" } {
  if (input.isLoading) return { state: "loading", message: "Loading your ecosystem…", ariaLive: "polite" };
  if (input.isError) {
    return { state: "error", message: "Something went wrong. Nothing was charged.", ariaLive: "assertive" };
  }
  if (input.ledgerEntries === 0 && input.entitlements === 0) {
    return { state: "empty", message: "Nothing here yet. Your first step takes under a minute.", ariaLive: "polite" };
  }
  return { state: "ready", message: "Up to date in simulated credits.", ariaLive: "polite" };
}

/** Accessibility contract every polished screen must meet. */
export const SCREEN_A11Y_CONTRACT = {
  minTouchTargetPx: 44,
  visibleFocus: true,
  ariaLiveStatus: true,
  headingHierarchy: true,
  reducedMotionRespected: true,
  largeTextSupported: true,
  mobileNoHorizontalOverflow: true,
  trustLabelVisible: true,
} as const;

export function auditScreenA11y(contract: typeof SCREEN_A11Y_CONTRACT): string[] {
  const issues: string[] = [];
  if (contract.minTouchTargetPx < 44) issues.push("touch target under 44px");
  for (const [key, value] of Object.entries(contract)) {
    if (key !== "minTouchTargetPx" && value !== true) issues.push(`a11y contract unmet: ${key}`);
  }
  return issues;
}

/**
 * Founding panel state. Validates a pseudonym handle only; stores nothing,
 * promises nothing, and never asks for email/phone in this UI.
 */
export function foundingPanelState(input: { handle: string; interests: string[] }): {
  errors: string[];
  ready: boolean;
  stored: false;
  promised: false;
  message: string;
} {
  const errors = validateWaitlistEntry({
    handle: input.handle.trim(),
    interests: input.interests,
    joinedDay: 0,
    consentToContact: false,
  });
  const ready = errors.length === 0;
  return {
    errors,
    ready,
    stored: false,
    promised: false,
    message: ready
      ? "Handle looks valid. Nothing is stored yet — founding signup opens with staging and counsel-reviewed terms."
      : "Fix the handle to preview founding signup. Use a pseudonym, never an email or phone number.",
  };
}

export function nextSprintAudit(): string[] {
  return [
    ...auditFirstImpression({
      ctas: [...HOME_PRIMARY_CTAS, ...HOME_QUICK_PILLS],
      headline: "One connected home for AI, learning, markets, and community",
      statusLine: "Testnet simulation · SKY444T is Sepolia testnet only — no mainnet, market price, or promised returns.",
    }),
    ...auditScreenA11y(SCREEN_A11Y_CONTRACT),
  ];
}
