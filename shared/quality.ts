/**
 * Billion-dollar quality layer: benchmarks, visual identity tokens,
 * experience targets, quality scorecard, 90-day transformation plan.
 *
 * Benchmarks (Apple polish, Google usability, Discord community,
 * OpenAI intelligence, enterprise engineering) are quality bars we
 * measure ourselves against — NOT affiliations, endorsements, or
 * valuation claims. Scorecard inputs are proposed, not measured
 * results, until instrumentation proves them.
 */

export const QUALITY_BENCHMARKS = [
  { benchmark: "Apple polish", bar: "Every pixel intentional; motion explains state; nothing janks." },
  { benchmark: "Google usability", bar: "Search-first, instant answers, forgiving inputs, accessible by default." },
  { benchmark: "Discord community", bar: "Presence, rooms, and belonging; people come for people." },
  { benchmark: "OpenAI intelligence", bar: "HOPE is genuinely useful, honest about limits, human-approved for consequences." },
  { benchmark: "Enterprise engineering", bar: "Typed contracts, tests, observability, rollback, audit — boring reliability." },
] as const;

export const VISUAL_IDENTITY = {
  palette: {
    deepNavy: "#050B1A",
    midnight: "#0A1633",
    electricBlue: "#2E7CF6",
    skyAccent: "#38BDF8",
    white: "#FFFFFF",
    mutedText: "#A8B8D8",
  },
  principles: [
    "Subtle gradients, controlled glass (blur only where it aids hierarchy)",
    "Smooth transitions that explain state changes, reduced-motion respected",
    "Consistent iconography, generous spacing, rounded corners",
    "Restraint: one accent per module, whitespace is a feature",
  ],
  moduleAccents: {
    hope: "#8B5CF6",
    skychat: "#2E7CF6",
    skycommunity: "#22C55E",
    skyschool: "#F59E0B",
    skymarket: "#EC4899",
  },
} as const;

/** WCAG contrast for the core text pairs (relative luminance). */
export function contrastRatio(fg: string, bg: string): number {
  const lum = (hex: string) => {
    const c = hex.replace("#", "");
    const rgb = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
    const lin = rgb.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
  };
  const [l1, l2] = [lum(fg), lum(bg)].sort((a, b) => b - a);
  return Math.round(((l1! + 0.05) / (l2! + 0.05)) * 100) / 100;
}

export const EXPERIENCE_TARGETS = {
  coreWebVitalsGood: { lcpMs: 2500, inpMs: 200, cls: 0.1 },
  navigationMs: 300,
  loadingSkeletonAfterMs: 150,
  messageDeliveryP95Ms: 2000,
  searchMs: 300,
  aiFirstTokenMs: 1500,
  note: "Targets, not claims. Baselines must be measured before any performance claim is published.",
} as const;

export function experienceCheck(measured: Partial<{ lcpMs: number; inpMs: number; cls: number; searchMs: number; messageDeliveryP95Ms: number }>) {
  const t = EXPERIENCE_TARGETS;
  const rows = [
    { metric: "LCP", target: t.coreWebVitalsGood.lcpMs, value: measured.lcpMs },
    { metric: "INP", target: t.coreWebVitalsGood.inpMs, value: measured.inpMs },
    { metric: "CLS", target: t.coreWebVitalsGood.cls, value: measured.cls },
    { metric: "Search", target: t.searchMs, value: measured.searchMs },
    { metric: "Message delivery p95", target: t.messageDeliveryP95Ms, value: measured.messageDeliveryP95Ms },
  ];
  return rows.map((r) => ({
    ...r,
    status: r.value === undefined ? "baseline not measured" : r.value <= r.target ? "good" : "needs work",
  }));
}

/** First 60 seconds: value before signup walls, progressive disclosure. */
export const FIRST_60_SECONDS = [
  { second: "0-5", step: "HOPE greets; one clear promise; demo usable immediately" },
  { second: "5-20", step: "Pick interests; shop shelf + first quest appear" },
  { second: "20-40", step: "Complete first quest; karma earned; streak started" },
  { second: "40-60", step: "Create identity (passkey/personhood) to keep progress; invite to a local circle" },
] as const;

export const QUALITY_DIMENSIONS = [
  "visual polish", "usability", "community warmth", "AI usefulness",
  "reliability", "performance", "accessibility", "security",
  "privacy", "support quality", "documentation",
] as const;

export type QualityInputs = Partial<Record<(typeof QUALITY_DIMENSIONS)[number], number>>;

/**
 * Quality scorecard. Inputs are PROPOSED scores (0-100) until measured
 * by instrumentation, audits, and user research. Missing dimensions
 * count as unmeasured, never as zero or as success.
 */
export function qualityScorecard(inputs: QualityInputs) {
  const measured = QUALITY_DIMENSIONS.filter((d) => typeof inputs[d] === "number");
  const average = measured.length
    ? Math.round((measured.reduce((sum, d) => sum + Math.max(0, Math.min(100, inputs[d]!)), 0) / measured.length) * 10) / 10
    : null;
  return {
    dimensions: QUALITY_DIMENSIONS.map((d) => ({ dimension: d, score: inputs[d] ?? null, status: inputs[d] === undefined ? "unmeasured" : "proposed-input" })),
    measuredCount: measured.length,
    totalDimensions: QUALITY_DIMENSIONS.length,
    averageOfMeasured: average,
    note: "Proposed inputs, not measured results. No dimension may be marketed until instrumented.",
  };
}

export const TRANSFORMATION_90_DAYS = [
  { days: "1-15", focus: "Architecture, design system, repo audit, security baseline" },
  { days: "16-30", focus: "Onboarding, SkyChat messaging, social/community" },
  { days: "31-45", focus: "HOPE intelligence, SkySchool education, language exchange" },
  { days: "46-60", focus: "SkyLive, marketplace, creator studio" },
  { days: "61-75", focus: "Mobile, testing depth, infrastructure (Redis/jobs, observability)" },
  { days: "76-90", focus: "Early access, feedback loops, reliability hardening" },
] as const;

export const SIGNATURE_PRODUCTS = [
  { product: "HOPE AI", why: "The guide and intelligence layer across every area." },
  { product: "SkyCommunity + SkyChat", why: "Belonging and conversation; the daily habit." },
  { product: "SkySchool", why: "Learning that earns karma and credentials; the growth engine." },
] as const;

export const OPERATING_PRINCIPLES = [
  "Honest labeling: simulated, testnet, modeled, planned — always.",
  "Alive without manipulation: real presence/activity/events; no artificial activity, fake engagement, or impersonation.",
  "Human approval for consequential agent actions; signed receipts for all.",
  "Baselines before claims; scorecard inputs are not results.",
  "Enterprise confidence: pentest plan, sessions, rate limiting, recovery, audit, encryption; CI/CD, staging/prod separation, backup + recovery tests, monitoring, CDN, load testing.",
  "AI reliability: provider fallbacks, cost monitoring, eval datasets, hallucination safeguards, human approval gates.",
  "Scope changes need Skyler approval (SCOPE_LOCK.md).",
] as const;

export function definitionOfSuccess() {
  return {
    statement:
      "A Fayetteville-born super-app people open daily because HOPE helps, community belongs, and learning pays off in karma — engineered to enterprise standards, honest about what is simulated, and never dependent on hype.",
    measuredBy: ["7-day retention", "AI task completion", "learning completion", "message delivery", "uptime", "support resolution"],
    neverMeasuredBy: ["token price", "valuation claims", "bought followers"],
  };
}
