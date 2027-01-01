/**
 * Engineering strategy artifacts: phases, workstreams, per-module
 * release checklist, success metrics, shared platform services.
 * Docs: ENGINEERING_STRATEGY.md, docs/BACKLOG.md.
 * Finance/Web3 stays early-access/experimental and restricted until
 * audited + legal gate. Nothing here deploys or mutates production.
 */

export const ENGINEERING_PHASES = [
  { phase: 1, name: "Stabilize", focus: "Repo audit, broken journeys, shared identity/permissions, testing foundation, staging verification (verify only)." },
  { phase: 2, name: "Core experience", focus: "SkyChat realtime, social + conversations, notifications, HOPE integration, onboarding." },
  { phase: 3, name: "Expand", focus: "SkySchool + language exchange, SkyLive, marketplace depth, creator studio." },
  { phase: 4, name: "Scale/optimize", focus: "Redis/BullMQ, DB optimization, caching, low-power/mobile performance, observability." },
  { phase: 5, name: "Commercial readiness", focus: "Legal gates, support/moderation staffing, pricing in credits, launch readiness review. Real money only after counsel + audit + Skyler approval." },
] as const;

export const WORKSTREAMS = [
  "SkyChat", "SkyCommunity", "HOPE AI", "SkySchool", "Language Exchange",
  "SkyLive", "SkyGaming", "Marketplace", "Digital Assets/Web3 (restricted)",
  "Creator Studio", "HOPE Charity", "Administration/Operator Console",
  "Identity/Security", "DevOps/Infrastructure", "Mobile/Accessibility",
] as const;

/** Each workstream ships code + tests + docs in reviewable PRs. */
export function workstreamDeliverable(workstream: string) {
  return {
    workstream,
    restricted: workstream.includes("restricted"),
    requiredArtifacts: ["code", "unit tests", "integration tests where applicable", "docs", "reviewable PR (no self-merge)"],
    releaseChecklist: RELEASE_CHECKLIST,
  };
}

export const RELEASE_CHECKLIST = [
  "frontend", "backend", "schema/migrations", "authz", "validation/errors",
  "unit tests", "integration tests", "e2e tests", "mobile", "accessibility",
  "performance", "security review", "monitoring/logging", "docs",
  "staging verification", "production approval (Skyler)",
] as const;

export type ChecklistState = Partial<Record<(typeof RELEASE_CHECKLIST)[number], boolean>>;

/** A module is release-ready only when every checklist item is true. */
export function releaseReadiness(moduleName: string, state: ChecklistState) {
  const missing = RELEASE_CHECKLIST.filter((item) => state[item] !== true);
  return {
    module: moduleName,
    ready: missing.length === 0,
    completed: RELEASE_CHECKLIST.length - missing.length,
    total: RELEASE_CHECKLIST.length,
    missing,
    note: "UI existing is not readiness. Production approval is Skyler's, per release.",
  };
}

export const SHARED_PLATFORM_SERVICES = [
  { service: "Identity & permissions", detail: "One ID (PGP/passkey/personhood), scoped roles, session/device management, MFA." },
  { service: "Notifications", detail: "Push/inbox with quiet hours, caps, categories; approvals break through, fun waits." },
  { service: "Realtime events", detail: "WebSocket presence/activity/typing with per-actor caps and labeled agents." },
  { service: "Jobs queue", detail: "Background jobs with backoff + dead-letter (Redis/BullMQ transport phased)." },
  { service: "Audit & receipts", detail: "Hash-chained audit, signed agent receipts, operator accountability." },
  { service: "Search & recommendations", detail: "Ecosystem search; user-controlled recommendation sliders with explanations." },
  { service: "Media pipeline", detail: "Upload validation, content-addressed ids, pinning plan, alt-text/captions." },
  { service: "Analytics", detail: "Privacy-preserving aggregates, k-anonymity, one metrics source of truth." },
  { service: "Feature flags & status", detail: "Deterministic rollout, kill switches, public status page." },
  { service: "Escrow & credits ledger", detail: "Simulated-credit escrow, reconciliation invariants, programmable milestones." },
] as const;

export type SuccessMetric = { metric: string; definition: string; target: string; guardrail?: string };

export const SUCCESS_METRICS: SuccessMetric[] = [
  { metric: "Registrations", definition: "New personhood-verified accounts", target: "measured weekly; no bought signups" },
  { metric: "WAU", definition: "Weekly active users (meaningful action, not pageview)", target: "growing with retention, not ads" },
  { metric: "7-day retention", definition: "Share of new users active on day 7", target: "improve cohort over cohort" },
  { metric: "Message delivery", definition: "SkyChat messages delivered <2s, p95", target: ">=99% within budget", guardrail: "quiet hours respected" },
  { metric: "AI task completion", definition: "Agent tasks completed within policy / attempted", target: "rising with approval-rate health", guardrail: "critical actions always human-approved" },
  { metric: "Learning completion", definition: "Sky School lessons/courses completed", target: "completion, not enrollment vanity" },
  { metric: "Marketplace conversion", definition: "Shop sessions ending in fulfilled orders (simulated credits)", target: "fulfilled, refund-adjusted", guardrail: "no pressure tactics" },
  { metric: "Uptime", definition: "Core API + realtime availability", target: ">=99.9% after Wave 1 hardening" },
  { metric: "Security incidents", definition: "Confirmed incidents by severity", target: "zero critical; honest postmortems" },
  { metric: "Support resolution", definition: "Median time to resolution by severity", target: "high <4h, low <24h" },
];

export function metricsReport(values: Partial<Record<string, number>>) {
  return SUCCESS_METRICS.map((m) => ({
    ...m,
    value: values[m.metric] ?? null,
    status: values[m.metric] === undefined ? "not yet instrumented" : "measured",
  }));
}

/** Phase gate: cannot claim a later phase while earlier exit criteria fail. */
export function phaseGate(currentPhase: number, exitCriteriaMet: boolean[]) {
  const phase = ENGINEERING_PHASES.find((p) => p.phase === currentPhase);
  if (!phase) throw new Error(`Unknown phase ${currentPhase}`);
  const met = exitCriteriaMet.filter(Boolean).length;
  return {
    phase: phase.phase,
    name: phase.name,
    exitCriteriaMet: met,
    exitCriteriaTotal: exitCriteriaMet.length,
    canAdvance: exitCriteriaMet.length > 0 && met === exitCriteriaMet.length,
    note: "Finance/Web3 remains restricted in every phase until audited + legal gate.",
  };
}

export const FIRST_30_60_DAYS = [
  { window: "Days 1-30", focus: ["reliability: broken journeys, error budgets, staging verification", "messaging: SkyChat realtime foundation (presence/typing/receipts/blocking)", "social: profiles, feed, conversations", "HOPE: integration + next-best-action + memory consent", "onboarding: first-60-seconds journey"] },
  { window: "Days 31-60", focus: ["notifications with quiet hours", "shared testing: unit/integration/e2e coverage on Wave 1 journeys", "operator console + moderation queues", "performance + low-power mobile pass", "Fayetteville beta readiness review"] },
] as const;
