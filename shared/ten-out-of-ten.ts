/**
 * Skycoin4444 10/10 execution plan — domain logic.
 *
 * Quality system only: metrics definitions, budgets, state requirements,
 * trust surface, circulation/flywheel/local/feedback loops, experiments
 * with consent, weekly scorecard, engineering excellence gates.
 * Honest status: definitions and guardrails; measurement goes live only
 * on staging with real (test) users. No deployment, no real money,
 * simulated credits, Sepolia testnet only.
 */

export type Metric = { id: string; label: string; target: string; measuredHow: string };

/** First 60 seconds: welcome -> secure account -> interests -> HOPE -> tour -> community -> first conversation -> first karma. */
export const FIRST_60_SECONDS: Metric[] = [
  { id: "time-to-first-value", label: "Median time to first meaningful action", target: "< 60s", measuredHow: "Funnel timestamps, privacy-preserving aggregates" },
  { id: "activation-rate", label: "New accounts completing first conversation + first karma", target: ">= 60% of signups (staging baseline first)", measuredHow: "Cohort funnel; no dark-pattern nudges counted" },
  { id: "onboarding-drop-off", label: "Largest single-step drop-off", target: "< 15% per step", measuredHow: "Step funnel with reason codes from feedback engine" },
  { id: "hope-intro-completion", label: "HOPE intro + guided tour completed or consciously skipped", target: ">= 80%", measuredHow: "Tour events; skip is a valid choice, never punished" },
  { id: "d1-return", label: "Day-1 return rate", target: "baseline on staging, then improve weekly", measuredHow: "Cohort retention; grace streaks, no punitive loss" },
];

/** Signature trio depth: HOPE AI, SkyCommunity + SkyChat, SkySchool. */
export const SIGNATURE_TRIO = [
  { id: "hope", label: "HOPE AI", depth: "Memory consent/export/delete, tool-use approval, eval suite, next-best-action, voice + on-device routing", qualityMetric: "Task completion rate; eval pass rate; approval-gate violations = 0" },
  { id: "community-chat", label: "SkyCommunity + SkyChat", depth: "Faces-first feed, forward-secret chat design, presence/typing/receipts, moderation + appeals, local discovery", qualityMetric: "Weekly active community members; message delivery >= 99.9% on staging; report resolution time" },
  { id: "sky-school", label: "SkySchool", depth: "Skill tree, adaptive lessons, HOPE tutor, certificates as credentials, kid-safe classes, instructor analytics", qualityMetric: "Lesson completion rate; quiz mastery gain; certificate verification rate" },
] as const;

/** Daily loop: HOPE brief, three quests, grace streak, agent away-report, co-op goal, festival. */
export const DAILY_LOOP = [
  "HOPE morning brief (opt-in, quiet hours respected)",
  "Three quests: one learn, one connect, one contribute",
  "Grace-day streak: missing a day never destroys progress",
  "Agent away-report: what your agents did, with receipts and approvals",
  "Co-op community goal + festival progress",
  "Weekly: governance, charity matching, new course, leaderboard reset",
] as const;

export type Budget = { id: string; label: string; budget: string };

/** Speed/polish budgets. Measured on staging; regressions block release. */
export const PERFORMANCE_BUDGETS: Budget[] = [
  { id: "lcp", label: "Largest Contentful Paint (mobile, staging)", budget: "<= 2.5s p75" },
  { id: "inp", label: "Interaction to Next Paint", budget: "<= 200ms p75" },
  { id: "cls", label: "Cumulative Layout Shift", budget: "<= 0.1" },
  { id: "api-p95", label: "Core API latency p95 (staging)", budget: "<= 400ms" },
  { id: "chat-delivery", label: "SkyChat message delivery success", budget: ">= 99.9%" },
  { id: "error-rate", label: "Client + server error rate", budget: "< 0.5% of sessions/requests" },
  { id: "a11y", label: "Accessibility", budget: "WCAG AA contrast; keyboard + screen-reader pass on signature journeys" },
];

/** Every surface ships all four states. Missing state = not done. */
export const REQUIRED_UI_STATES = ["loading", "empty", "error-with-recovery", "success"] as const;

export function uiStateAudit(surfaceStates: Record<string, string[]>): string[] {
  const problems: string[] = [];
  for (const [surface, states] of Object.entries(surfaceStates)) {
    for (const required of REQUIRED_UI_STATES) {
      if (!states.includes(required)) problems.push(`${surface} missing ${required} state`);
    }
  }
  return problems;
}

/** Trust labels / receipts / appeals. */
export const TRUST_LABELS = ["live", "beta", "simulation", "unavailable"] as const;
export type TrustLabel = (typeof TRUST_LABELS)[number];

export function trustSurfaceCheck(input: {
  label: TrustLabel;
  agentDisclosed: boolean;
  receiptIssued: boolean;
  appealPath: boolean;
}): string[] {
  const problems: string[] = [];
  if (!input.agentDisclosed) problems.push("AI agent activity must be disclosed");
  if (!input.receiptIssued) problems.push("consequential actions need a verifiable receipt");
  if (!input.appealPath) problems.push("moderation/money decisions need an appeal path with SLA");
  return problems;
}

/** Economy circulation: utility in, utility out; never price pumping. */
export const ECONOMY_CIRCULATION = {
  sources: ["quests/contribution rewards", "creator sales in credits", "SkySchool completion", "charity matching pool"],
  sinks: ["shop purchases", "course enrollment", "agent services", "charity giving", "collectibles (earned/purchased, no loot boxes)"],
  metric: "Circulation ratio = credits spent on utility / credits issued, weekly; treasury + burn/fee accounting public",
  guardrails: ["simulated credits on staging", "spending caps + cooldowns", "no cash-out/payouts until legal gates", "no wash/fake activity"],
} as const;

/** Creator flywheel: create -> audience -> credits -> better tools -> create. */
export const CREATOR_FLYWHEEL = [
  "Creator Studio + SkyLive + Dream Studio publishing into one shop",
  "Revenue share in credits with transparent ledger (70/20/10 games split)",
  "Audience tools: shelves, scheduled drops, live Q&A, analytics",
  "Remix culture with attribution and provenance",
  "Metric: creators earning credits weekly; repeat-publish rate",
] as const;

/** Fayetteville local roots: online ecosystem, offline heart. */
export const LOCAL_ROOTS = [
  "Living Fayetteville map: check-ins, local quests, business shelves",
  "Events & Local: chess nights, networking, charity drives (personhood check-in)",
  "Local Services + Jobs & Gigs with reputation and escrow design",
  "Hive/NWA community bridges without spam; real-photo, real-story intros",
  "Metric: local events attended; local creators/businesses active weekly",
] as const;

/** Feedback engine + experiments with consent. */
export const FEEDBACK_ENGINE = {
  channels: ["in-app feedback with context", "HOPE-collected themes (consent)", "weekly user interviews on staging", "public known-issues list"],
  experiments: "A/B only with consent, pre-registered hypothesis + success metric, no dark patterns, results in weekly scorecard",
  metric: "Feedback-to-fix cycle time; experiment win rate with guardrail metrics unharmed",
} as const;

export type Experiment = {
  id: string;
  hypothesis: string;
  successMetric: string;
  guardrailMetric: string;
  consentRequired: boolean;
  darkPattern: boolean;
};

export function validateExperiment(exp: Experiment): string[] {
  const problems: string[] = [];
  if (!exp.consentRequired) problems.push("experiments require user consent");
  if (exp.darkPattern) problems.push("dark patterns are banned");
  if (!exp.hypothesis || !exp.successMetric || !exp.guardrailMetric) {
    problems.push("hypothesis, success metric, and guardrail metric are required");
  }
  return problems;
}

/** Weekly scorecard: one page, honest numbers, staging-labeled. */
export const WEEKLY_SCORECARD = [
  "Activation: first-60s funnel + D1/D7 return",
  "Signature trio: HOPE completion/evals, community WAU + chat delivery, school completion/mastery",
  "Daily loop: quest completion, grace-streak health, co-op goal progress",
  "Quality: performance budgets, error rate, a11y, state-coverage audit",
  "Trust: label accuracy, receipts issued, appeals + resolution SLA",
  "Economy: circulation ratio, treasury reconciliation, creator earnings",
  "Local: events, check-ins, local creators/businesses active",
  "Feedback: top themes, fixes shipped, experiments + guardrails",
  "Engineering: CI pass rate, staging uptime, backup/restore drill, security findings",
] as const;

/** Engineering excellence gates (see TESTNET_STAGING_PLAN.md). */
export const ENGINEERING_EXCELLENCE = [
  "CI: typecheck, lint, shared/static/DB suites green before merge; Skyler merges",
  "Staging: Sepolia + simulated credits, TESTNET labels, manual promotion",
  "Monitoring: health, errors, latency, alerts, status messaging",
  "Backups: automated + restore drills; rollback rehearsed",
  "Security: review + pentest before money surfaces; secrets in manager only",
  "Definition of done: workflow, backend, permissions, notifications, mobile, states, tests, docs, staging verification",
] as const;

export function tenOutOfTenAudit() {
  return {
    first60Metrics: FIRST_60_SECONDS.length,
    signatureTrio: SIGNATURE_TRIO.length,
    budgets: PERFORMANCE_BUDGETS.length,
    scorecardSections: WEEKLY_SCORECARD.length,
    honestStatus:
      "10/10 plan definitions and guardrails only: metrics measured on staging after Skyler approves deploy; nothing deployed, simulated credits, Sepolia only, no real money.",
  };
}
