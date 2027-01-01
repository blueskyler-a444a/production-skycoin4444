/**
 * Skycoin4444 design system tokens + UX patterns.
 * Dark sky theme, Skyler blue, big type, generous spacing, mobile-first,
 * completion-rewarding motion (respecting reduced motion), accessible
 * contrast (WCAG AA checked in tests), HOPE guides to next best action.
 */

export const SKY_TOKENS = {
  color: {
    sky900: "#050B18", // app background
    sky800: "#0A1628", // surface
    sky700: "#12233D", // raised surface
    skylerBlue: "#4DA3FF", // primary accent
    skylerBlueDeep: "#1D6FE0",
    textPrimary: "#F2F7FF",
    textSecondary: "#B9CBE4",
    success: "#3DDC97",
    warning: "#FFC24D",
    danger: "#FF7A7A",
    onPrimary: "#04101F",
  },
  type: {
    display: "2.5rem",
    h1: "2rem",
    h2: "1.5rem",
    h3: "1.25rem",
    body: "1rem",
    small: "0.875rem",
    lineHeight: 1.55,
  },
  space: { xs: 4, sm: 8, md: 16, lg: 24, xl: 40, xxl: 64 },
  radius: { sm: 10, md: 16, lg: 24, pill: 999 },
  touchTargetMinPx: 44,
  motion: {
    /** Completion-rewarding, never punishing. */
    celebrateMs: 600,
    transitionMs: 200,
    respectReducedMotion: true,
  },
} as const;

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** WCAG contrast ratio between two hex colors. */
export function contrastRatio(foreground: string, background: string): number {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light! + 0.05) / (dark! + 0.05);
}

export const TEXT_CONTRAST_PAIRS: Array<[string, string, string]> = [
  ["textPrimary on sky900", SKY_TOKENS.color.textPrimary, SKY_TOKENS.color.sky900],
  ["textPrimary on sky800", SKY_TOKENS.color.textPrimary, SKY_TOKENS.color.sky800],
  ["textSecondary on sky900", SKY_TOKENS.color.textSecondary, SKY_TOKENS.color.sky900],
  ["textSecondary on sky800", SKY_TOKENS.color.textSecondary, SKY_TOKENS.color.sky800],
  ["skylerBlue on sky900", SKY_TOKENS.color.skylerBlue, SKY_TOKENS.color.sky900],
  ["onPrimary on skylerBlue", SKY_TOKENS.color.onPrimary, SKY_TOKENS.color.skylerBlue],
];

/** Information architecture: shop front door, hubs, distinct rooms. */
export const NAVIGATION = [
  { id: "shop", label: "Shop", kind: "front-door", hint: "Search-first, category chips, one-tap cart" },
  { id: "identity", label: "Identity", kind: "hub", hint: "Personhood badge, credentials, reputation" },
  { id: "money", label: "Money", kind: "hub", hint: "One calm balance and ledger, risk controls one tap away" },
  { id: "agents", label: "Agents", kind: "hub", hint: "Mission-control roster, activity, approval queue" },
  { id: "trust-safety", label: "Safety", kind: "hub", hint: "Transparent moderation log and appeals" },
  { id: "rewards", label: "Rewards", kind: "hub", hint: "One progression spine, visible everywhere" },
  { id: "social", label: "Social", kind: "room", hint: "Warm, faces-first, agents labeled" },
  { id: "sky-school", label: "Sky School", kind: "room", hint: "Visible progress, skill tree, adaptive next lesson" },
  { id: "charity", label: "Charity", kind: "room", hint: "Donation journey timeline, radical transparency" },
  { id: "governance", label: "Governance", kind: "room", hint: "Plain-language proposals, treasury effects pre-vote" },
] as const;

export type NextAction = { label: string; destination: string; reason: string };

/** HOPE as guide: pick the single next best action from member state. */
export function hopeNextBestAction(state: {
  questsRemaining: number;
  pendingApprovals: number;
  streakAtRisk: boolean;
  hasPersonhood: boolean;
  cartItems: number;
}): NextAction {
  if (state.pendingApprovals > 0) {
    return { label: "Review agent approvals", destination: "agents", reason: `${state.pendingApprovals} action(s) waiting on you.` };
  }
  if (!state.hasPersonhood) {
    return { label: "Claim your personhood badge", destination: "identity", reason: "Unlocks trust-visible identity across the ecosystem." };
  }
  if (state.cartItems > 0) {
    return { label: "Finish checkout", destination: "shop", reason: `${state.cartItems} item(s) in your cart.` };
  }
  if (state.streakAtRisk) {
    return { label: "Keep your streak (grace day ready)", destination: "rewards", reason: "One small quest keeps it alive." };
  }
  if (state.questsRemaining > 0) {
    return { label: "Do today's quest", destination: "rewards", reason: `${state.questsRemaining} quest(s) left today.` };
  }
  return { label: "Browse the shop", destination: "shop", reason: "New shelves picked for you." };
}

export const UX_PATTERNS = {
  emptyState: "Illustration + one sentence + single primary action. Never a dead end.",
  loading: "Skeleton loaders matching final layout; no spinners for content areas.",
  error: "Plain-language cause, retry action, support path. Never blame the user.",
  toast: "Confirm completion, offer undo where reversible, auto-dismiss, respect quiet hours for non-urgent.",
  forms: "Inline validation on blur, errors summarized at top, labels always visible, 44px targets.",
  search: "Search-first with category chips, recent searches, zero-results suggestions.",
  focus: "Visible 3px Skyler-blue focus ring, full keyboard path, skip-to-content link.",
  motion: "Celebrate completion (600ms), calm transitions (200ms), honor prefers-reduced-motion and low-power mode.",
  dashboard: "One balance, one progression spine, sparklines over dense charts, numbers with plain labels.",
  onboarding: "Three steps max: identity, first quest, shop tour. HOPE narrates, skippable anytime.",
} as const;
