/**
 * Improvement plan execution, in Skyler's approved priority order:
 * 1 depth over breadth, 2 signature trio first, 3 first-60-seconds,
 * 4 daily loop, 5 trust everywhere, 6 economy circulation metrics,
 * 7 local roots (Fayetteville), 8 creator flywheel, 9 engineering
 * quality baselines, 10 feedback engine. Docs: docs/IMPROVEMENT_PLAN.md.
 */
import { trustLabel, type TrustLabel } from "./feature-blueprint";

export const IMPROVEMENT_PRIORITIES = [
  "Depth over breadth: definition of done per area before new areas",
  "Signature trio first: HOPE, SkyCommunity+SkyChat, SkySchool",
  "First-60-seconds onboarding with progressive disclosure",
  "Daily loop: HOPE brief, 3 quests, grace streak, agent away-report, co-op goal",
  "Trust everywhere: personhood, ledgers, rarity, appeals, live/beta/simulation labels",
  "Economy circulation metrics (utility, not price)",
  "Local roots: Fayetteville first",
  "Creator flywheel",
  "Engineering quality: scorecard, Core Web Vitals, delivery, uptime, security, backups baselines",
  "Feedback engine: founding members, waitlist, in-app feedback, metrics, weekly iteration",
] as const;

/* 1. Depth over breadth */
export type AreaDepth = {
  area: string;
  workflow: boolean;
  backend: boolean;
  permissions: boolean;
  notifications: boolean;
  mobile: boolean;
  measurableQuality: boolean;
  tests: boolean;
  docs: boolean;
};

export function definitionOfDone(area: AreaDepth) {
  const checks = Object.entries(area).filter(([k]) => k !== "area");
  const missing = checks.filter(([, v]) => !v).map(([k]) => k);
  return {
    area: area.area,
    done: missing.length === 0,
    depthPct: Math.round(((checks.length - missing.length) / checks.length) * 100),
    missing,
    rule: "No new breadth until signature trio reaches done; depth beats area count.",
  };
}

/* 2. Signature trio */
export const SIGNATURE_TRIO = ["HOPE AI", "SkyCommunity+SkyChat", "SkySchool"] as const;

export function trioReadiness(areas: AreaDepth[]) {
  const trio = areas.filter((a) => (SIGNATURE_TRIO as readonly string[]).includes(a.area));
  return {
    areas: trio.map(definitionOfDone),
    allDone: trio.length === 3 && trio.every((a) => definitionOfDone(a).done),
    nextFocus: trio.map(definitionOfDone).sort((a, b) => a.depthPct - b.depthPct)[0]?.area ?? null,
  };
}

/* 3. First 60 seconds, progressive disclosure */
export type OnboardingStep = { id: string; label: string; reveals: string; requiresAccount: boolean };

export const ONBOARDING_STEPS: OnboardingStep[] = [
  { id: "greet", label: "HOPE greets, promise in one line", reveals: "demo", requiresAccount: false },
  { id: "interests", label: "Pick interests", reveals: "personalized shelf + first quest", requiresAccount: false },
  { id: "first-quest", label: "Complete first quest, earn karma", reveals: "streak + rewards", requiresAccount: false },
  { id: "identity", label: "Create identity to keep progress", reveals: "personhood badge + wallet (simulated)", requiresAccount: true },
  { id: "circle", label: "Join a local circle", reveals: "SkyCommunity + SkyChat rooms", requiresAccount: true },
];

export function onboardingProgress(completedStepIds: string[]) {
  const done = ONBOARDING_STEPS.filter((s) => completedStepIds.includes(s.id));
  const next = ONBOARDING_STEPS.find((s) => !completedStepIds.includes(s.id)) ?? null;
  return {
    completed: done.length,
    total: ONBOARDING_STEPS.length,
    pct: Math.round((done.length / ONBOARDING_STEPS.length) * 100),
    nextStep: next,
    valueBeforeAccount: done.some((s) => s.id === "first-quest"),
  };
}

/* 4. Daily loop */
export function dailyLoop(input: {
  name: string;
  quests: Array<{ title: string; done: boolean }>;
  streak: number;
  graceDays: number;
  agentAwayReport: Array<{ agent: string; summary: string }>;
  coopPct: number;
}) {
  const questsLeft = input.quests.filter((q) => !q.done).length;
  return {
    brief: `${input.name}: ${input.quests.length - questsLeft}/${input.quests.length} quests done, streak ${input.streak} (${input.graceDays} grace), co-op ${Math.round(input.coopPct)}%.`,
    quests: input.quests.slice(0, 3),
    streakProtected: input.graceDays > 0 || questsLeft === 0,
    awayReport: input.agentAwayReport.map((r) => ({ ...r, label: `${r.agent} (AI agent)` })),
    coopPct: Math.max(0, Math.min(100, input.coopPct)),
    complete: questsLeft === 0,
  };
}

/* 5. Trust everywhere */
export function trustSurface(input: {
  personhoodVerified: boolean;
  ledgerValid: boolean;
  rarityTransparent: boolean;
  appealsOpen: number;
  deployed: boolean;
  operational: boolean;
  simulated: boolean;
}): { label: TrustLabel; signals: string[]; warnings: string[] } {
  const { label } = trustLabel(input);
  const signals: string[] = [];
  const warnings: string[] = [];
  if (input.personhoodVerified) signals.push("personhood verified");
  else warnings.push("personhood not verified");
  if (input.ledgerValid) signals.push("hash-linked ledger verifies");
  else warnings.push("ledger verification failed — investigate before trusting");
  if (input.rarityTransparent) signals.push("collectible supply transparent");
  if (input.appealsOpen > 0) signals.push(`${input.appealsOpen} appeals in transparent queue`);
  return { label, signals, warnings };
}

/* 6. Economy circulation metrics */
export function circulationMetrics(input: {
  issued: number;
  circulating: number;
  treasury: number;
  burned: number;
  charity: number;
  utilityVolume: number;
  activeUsers: number;
}) {
  const reconciles = Math.abs(input.circulating + input.treasury + input.burned - input.issued) < 0.01;
  return {
    reconciles,
    velocity: input.circulating > 0 ? Math.round((input.utilityVolume / input.circulating) * 100) / 100 : 0,
    charitySharePct: input.issued > 0 ? Math.round((input.charity / input.issued) * 1000) / 10 : 0,
    creditsPerActiveUser: input.activeUsers > 0 ? Math.round(input.circulating / input.activeUsers) : 0,
    note: "Circulation = utility moving through shop/courses/agents/charity. Never price.",
  };
}

/* 7. Local roots */
export function localRoots(input: { city: string; localSellers: number; localEvents: number; localMembers: number; totalMembers: number }) {
  return {
    city: input.city,
    localSharePct: input.totalMembers > 0 ? Math.round((input.localMembers / input.totalMembers) * 100) : 0,
    localSellers: input.localSellers,
    localEvents: input.localEvents,
    strategy: "Fayetteville/NWA first: chess nights, Hive networking, local makers in the shop, charity partners modeled transparently.",
  };
}

/* 8. Creator flywheel */
export function creatorFlywheel(input: {
  creators: number;
  listings: number;
  fulfilledOrders: number;
  students: number;
  repeatBuyers: number;
  buyers: number;
}) {
  return {
    supplyPerCreator: input.creators > 0 ? Math.round((input.listings / input.creators) * 10) / 10 : 0,
    fulfillmentRate: input.listings > 0 ? Math.round((input.fulfilledOrders / input.listings) * 100) : 0,
    repeatBuyerPct: input.buyers > 0 ? Math.round((input.repeatBuyers / input.buyers) * 100) : 0,
    students: input.students,
    loop: "Creators list/teach -> agents promote within policy -> escrow protects both sides -> reputation compounds -> more creators.",
  };
}

/* 9. Engineering quality baselines */
export type QualityBaselines = {
  lcpMs?: number;
  inpMs?: number;
  cls?: number;
  messageDeliveryP95Ms?: number;
  uptimePct?: number;
  securityIncidentsCritical?: number;
  lastBackupRestoreTestDaysAgo?: number;
};

export function baselineReport(b: QualityBaselines) {
  const rows = [
    { metric: "LCP ms", value: b.lcpMs, target: "<=2500", ok: b.lcpMs === undefined ? null : b.lcpMs <= 2500 },
    { metric: "INP ms", value: b.inpMs, target: "<=200", ok: b.inpMs === undefined ? null : b.inpMs <= 200 },
    { metric: "CLS", value: b.cls, target: "<=0.1", ok: b.cls === undefined ? null : b.cls <= 0.1 },
    { metric: "Message delivery p95 ms", value: b.messageDeliveryP95Ms, target: "<=2000", ok: b.messageDeliveryP95Ms === undefined ? null : b.messageDeliveryP95Ms <= 2000 },
    { metric: "Uptime %", value: b.uptimePct, target: ">=99.9", ok: b.uptimePct === undefined ? null : b.uptimePct >= 99.9 },
    { metric: "Critical security incidents", value: b.securityIncidentsCritical, target: "0", ok: b.securityIncidentsCritical === undefined ? null : b.securityIncidentsCritical === 0 },
    { metric: "Days since backup restore test", value: b.lastBackupRestoreTestDaysAgo, target: "<=30", ok: b.lastBackupRestoreTestDaysAgo === undefined ? null : b.lastBackupRestoreTestDaysAgo <= 30 },
  ];
  return {
    rows: rows.map((r) => ({ ...r, value: r.value ?? null, status: r.ok === null ? "baseline not measured" : r.ok ? "good" : "needs work" })),
    measuredCount: rows.filter((r) => r.ok !== null).length,
    note: "Baselines before claims; unmeasured is labeled, never assumed good.",
  };
}

/* 10. Feedback engine */
export type FeedbackItem = { id: string; source: "founding-member" | "waitlist" | "in-app"; theme: string; severity: "low" | "high"; at: number };

export function feedbackDigest(items: FeedbackItem[], weekStart: number) {
  const week = items.filter((i) => i.at >= weekStart);
  const byTheme = new Map<string, number>();
  for (const item of week) byTheme.set(item.theme, (byTheme.get(item.theme) ?? 0) + 1);
  return {
    totalThisWeek: week.length,
    highSeverity: week.filter((i) => i.severity === "high").length,
    topThemes: [...byTheme.entries()].map(([theme, count]) => ({ theme, count })).sort((a, b) => b.count - a.count).slice(0, 5),
    cadence: "Weekly iteration: digest -> prioritize -> ship -> tell founding members what changed.",
  };
}

export function waitlistStats(input: { signups: number; invited: number; activated: number }) {
  return {
    ...input,
    activationPct: input.invited > 0 ? Math.round((input.activated / input.invited) * 100) : 0,
    note: "Waitlist honesty: real counts only, no inflated social proof.",
  };
}
