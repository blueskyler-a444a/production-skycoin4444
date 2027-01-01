/**
 * Founding-user readiness: waitlist/invites, privacy-safe onboarding funnel,
 * feedback/support intake, moderation + appeals queues, terms/privacy draft
 * placeholders, abuse rate limits, and accessibility/mobile checks.
 *
 * Pure logic only. Nothing here collects or stores real personal data:
 * waitlist entries are opaque handles, funnel metrics are aggregate counts
 * with small-cell suppression, and intake text is redacted before queueing.
 * Simulation/testnet only — no payments, custody, minting, mainnet,
 * gambling, pumping, or fake engagement. Terms/privacy content below is a
 * draft placeholder checklist for counsel, NOT legal advice.
 */

export const FOUNDING_GUARDRAILS = {
  simulationOnly: true,
  collectsPersonalData: false,
  payments: false,
  custody: false,
  minting: false,
  mainnet: false,
  gambling: false,
  pumping: false,
  fakeEngagement: false,
  agentCanFinalBan: false,
  legalAdvice: false,
} as const;

/** Deterministic non-cryptographic hash for opaque ids/dedupe (not security). */
export function opaqueId(seed: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < seed.length; i++) {
    const c = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + c, 0x85ebca6b) >>> 0;
  }
  return `sky-${h1.toString(36)}${h2.toString(36)}`;
}

const EMAIL_LIKE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE_LIKE = /(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}/;

/** Redact emails, phone numbers, and long secret-looking tokens from text. */
export function redactIntakeText(text: string): { text: string; redactions: number } {
  let redactions = 0;
  const sub = (re: RegExp, label: string) => (m: string) => {
    redactions += 1;
    return label;
  };
  const out = text
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, sub(EMAIL_LIKE, "[email redacted]"))
    .replace(/(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}/g, sub(PHONE_LIKE, "[phone redacted]"))
    .replace(/\b(?:sk|pk|api|key|token|secret)[-_][A-Za-z0-9-_]{12,}\b/gi, sub(/x/, "[secret redacted]"))
    .replace(/\b0x[a-fA-F0-9]{40,}\b/g, sub(/x/, "[address redacted]"));
  return { text: out.slice(0, 2000), redactions };
}

// ---------------------------------------------------------------- waitlist
export type WaitlistWave = { wave: number; capacity: number; opensAtDay: number };
export const WAITLIST_WAVES: WaitlistWave[] = [
  { wave: 1, capacity: 50, opensAtDay: 0 },
  { wave: 2, capacity: 250, opensAtDay: 14 },
  { wave: 3, capacity: 1000, opensAtDay: 30 },
];

export type WaitlistEntry = {
  handle: string; // opaque, user-chosen pseudonym — never an email/phone
  interests: string[];
  joinedDay: number;
  consentToContact: boolean; // contact happens outside this system; no address stored here
};

export function validateWaitlistEntry(e: WaitlistEntry): string[] {
  const errors: string[] = [];
  if (!/^[a-z0-9][a-z0-9_-]{2,29}$/i.test(e.handle)) errors.push("handle must be 3-30 chars: letters, numbers, - or _");
  if (EMAIL_LIKE.test(e.handle) || PHONE_LIKE.test(e.handle)) errors.push("handle must not be an email or phone number");
  if (e.interests.length > 8) errors.push("at most 8 interests");
  if (e.interests.some((i) => i.length > 40 || EMAIL_LIKE.test(i))) errors.push("interests must be short labels, no contact info");
  if (!Number.isInteger(e.joinedDay) || e.joinedDay < 0) errors.push("joinedDay must be a non-negative integer day offset");
  return errors;
}

/** Assign entries to waves in join order; overflow waits, nobody is promised a spot. */
export function assignWaitlistWaves(entries: WaitlistEntry[], day: number) {
  const sorted = [...entries].sort((a, b) => a.joinedDay - b.joinedDay || a.handle.localeCompare(b.handle));
  let idx = 0;
  const waves = WAITLIST_WAVES.map((w) => {
    const open = day >= w.opensAtDay;
    const members = open ? sorted.slice(idx, idx + w.capacity) : [];
    if (open) idx += members.length;
    return { ...w, open, admitted: members.map((m) => m.handle), seatsLeft: open ? w.capacity - members.length : w.capacity };
  });
  return { waves, waiting: sorted.slice(idx).map((m) => m.handle), promised: false as const };
}

export type Invite = { code: string; wave: number; issuedDay: number; expiresDay: number; redeemedBy?: string };
export function issueInvite(handle: string, wave: number, issuedDay: number, ttlDays = 14): Invite {
  return { code: opaqueId(`invite:${handle}:${wave}:${issuedDay}`), wave, issuedDay, expiresDay: issuedDay + ttlDays };
}
export function redeemInvite(invite: Invite, handle: string, day: number): { ok: boolean; invite: Invite; reason?: string } {
  if (invite.redeemedBy) return { ok: false, invite, reason: "invite already redeemed (single-use)" };
  if (day > invite.expiresDay) return { ok: false, invite, reason: "invite expired" };
  if (day < invite.issuedDay) return { ok: false, invite, reason: "invite not yet valid" };
  return { ok: true, invite: { ...invite, redeemedBy: handle } };
}

// ------------------------------------------------- onboarding funnel metrics
export const FUNNEL_STEPS = ["landed", "waitlisted", "invited", "account_created", "hope_intro", "first_quest", "first_post_or_lesson", "day7_return"] as const;
export type FunnelStep = (typeof FUNNEL_STEPS)[number];
export const K_ANONYMITY_MIN = 5;

/**
 * Aggregate-only funnel. Input is counts per step (no user ids, no events
 * with identifiers). Cells below K are suppressed so small cohorts cannot
 * be singled out; conversions are computed only from unsuppressed cells.
 */
export function onboardingFunnel(counts: Partial<Record<FunnelStep, number>>) {
  const steps = FUNNEL_STEPS.map((step, i) => {
    const raw = Math.max(0, Math.floor(counts[step] ?? 0));
    const suppressed = raw > 0 && raw < K_ANONYMITY_MIN;
    const prevRaw = i === 0 ? null : Math.max(0, Math.floor(counts[FUNNEL_STEPS[i - 1]] ?? 0));
    const conversionFromPrev =
      prevRaw !== null && prevRaw >= K_ANONYMITY_MIN && !suppressed && prevRaw > 0
        ? Math.round((raw / prevRaw) * 1000) / 10
        : null;
    return { step, count: suppressed ? null : raw, suppressed, conversionFromPrevPct: conversionFromPrev };
  });
  const monotonic = FUNNEL_STEPS.every((s, i) => i === 0 || (counts[s] ?? 0) <= (counts[FUNNEL_STEPS[i - 1]] ?? 0));
  return { steps, kAnonymityMin: K_ANONYMITY_MIN, containsIdentifiers: false as const, monotonic, note: "Aggregate counts only; cells under 5 suppressed. No per-user tracking in this module." };
}

// ------------------------------------------------------- feedback / support
export type IntakeCategory = "bug" | "idea" | "account_help" | "safety" | "accessibility" | "other";
export type IntakeItem = {
  id: string; category: IntakeCategory; severity: 1 | 2 | 3 | 4; // 4 = urgent
  summary: string; redactions: number; submittedDay: number; slaHours: number; status: "queued";
};
const SLA_HOURS: Record<number, number> = { 4: 4, 3: 24, 2: 72, 1: 168 };

export function intakeFeedback(input: { category: IntakeCategory; severity: 1 | 2 | 3 | 4; text: string; submittedDay: number }): IntakeItem {
  const { text, redactions } = redactIntakeText(input.text.trim());
  return {
    id: opaqueId(`intake:${input.category}:${text}:${input.submittedDay}`),
    category: input.category, severity: input.severity,
    summary: text.slice(0, 500), redactions, submittedDay: input.submittedDay,
    slaHours: SLA_HOURS[input.severity], status: "queued",
  };
}

/** Priority queue: severity first, then oldest. Duplicates (same id) collapse. */
export function prioritizeIntake(items: IntakeItem[]): IntakeItem[] {
  const seen = new Set<string>();
  return [...items]
    .sort((a, b) => b.severity - a.severity || a.submittedDay - b.submittedDay)
    .filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)));
}

// ---------------------------------------------------- moderation / appeals
export type ReportReason = "spam" | "harassment" | "scam" | "impersonation" | "child_safety" | "other";
export type ModAction = "none" | "hide_content" | "warn" | "limit_posting" | "suspend" | "ban";
export const ACTION_LADDER: ModAction[] = ["none", "hide_content", "warn", "limit_posting", "suspend", "ban"];
const REASON_SEVERITY: Record<ReportReason, number> = { child_safety: 4, scam: 3, harassment: 3, impersonation: 2, spam: 1, other: 1 };

export function moderationQueue(reports: { id: string; reason: ReportReason; reportedDay: number; priorStrikes: number }[]) {
  return reports
    .map((r) => {
      const severity = Math.min(4, REASON_SEVERITY[r.reason] + (r.priorStrikes >= 2 ? 1 : 0));
      // Agents may hide/warn/limit; suspend/ban always need a human decision.
      const suggestedAction: ModAction = severity >= 4 ? "limit_posting" : severity === 3 ? "hide_content" : severity === 2 ? "warn" : "hide_content";
      return { ...r, severity, slaHours: SLA_HOURS[severity], suggestedAction, humanDecisionRequiredFor: ["suspend", "ban"] as ModAction[], agentCanFinalBan: false as const };
    })
    .sort((a, b) => b.severity - a.severity || a.reportedDay - b.reportedDay);
}

export function validateModAction(input: { action: ModAction; decidedBy: "agent" | "human"; humanApproved: boolean }): string[] {
  const errors: string[] = [];
  if ((input.action === "suspend" || input.action === "ban") && input.decidedBy !== "human") errors.push(`${input.action} requires a human decision; agents cannot final-ban`);
  if ((input.action === "suspend" || input.action === "ban") && !input.humanApproved) errors.push(`${input.action} requires recorded human approval`);
  return errors;
}

export function appealWindow(actionDay: number, appealDay: number, windowDays = 30) {
  const within = appealDay >= actionDay && appealDay - actionDay <= windowDays;
  return { withinWindow: within, windowDays, reviewerMustDifferFromDecider: true as const, slaHours: 72 };
}

// ------------------------------------------- terms / privacy draft placeholders
export const LEGAL_DRAFT_PLACEHOLDERS = {
  status: "draft_placeholder_not_legal_advice",
  counselReviewRequired: true,
  termsSections: [
    "[COUNSEL] eligibility and account rules",
    "[COUNSEL] acceptable use and community standards",
    "[COUNSEL] simulated credits / testnet token: no monetary value, no promised returns",
    "[COUNSEL] user content license and creator terms",
    "[COUNSEL] moderation, suspension, and appeals process",
    "[COUNSEL] disclaimers, liability limits, dispute resolution",
    "[COUNSEL] changes to terms and notice period",
  ],
  privacySections: [
    "[COUNSEL] what data is collected and why (data minimization)",
    "[COUNSEL] HOPE AI memory consent, export, and deletion",
    "[COUNSEL] cookies/analytics and opt-outs",
    "[COUNSEL] child safety and age gates",
    "[COUNSEL] data retention, security, and breach notice",
    "[COUNSEL] user rights: access, correction, deletion, portability",
    "[COUNSEL] third-party processors list",
  ],
  acceptanceRecordShape: { version: "draft-0", acceptedDayOffset: "integer", handle: "opaque pseudonym only" },
} as const;

// ------------------------------------------------------------- abuse limits
export type RateLimitRule = { action: string; maxPerWindow: number; windowMinutes: number };
export const FOUNDING_RATE_LIMITS: RateLimitRule[] = [
  { action: "waitlist_join", maxPerWindow: 3, windowMinutes: 60 },
  { action: "invite_redeem", maxPerWindow: 5, windowMinutes: 60 },
  { action: "feedback_submit", maxPerWindow: 10, windowMinutes: 60 },
  { action: "report_submit", maxPerWindow: 20, windowMinutes: 60 },
  { action: "appeal_submit", maxPerWindow: 3, windowMinutes: 1440 },
];

/** Pure token-bucket check over attempt timestamps (minutes). */
export function checkRateLimit(rule: RateLimitRule, attemptMinutes: number[], nowMinute: number) {
  const inWindow = attemptMinutes.filter((t) => nowMinute - t < rule.windowMinutes && t <= nowMinute).length;
  const allowed = inWindow < rule.maxPerWindow;
  const oldest = Math.min(...attemptMinutes.filter((t) => nowMinute - t < rule.windowMinutes), nowMinute);
  return { allowed, used: inWindow, limit: rule.maxPerWindow, retryAfterMinutes: allowed ? 0 : Math.max(1, rule.windowMinutes - (nowMinute - oldest)) };
}

// ------------------------------------------------- accessibility / mobile
export type ScreenContract = {
  name: string; minTouchTargetPx: number; textContrastRatio: number;
  hasLabels: boolean; respectsReducedMotion: boolean; supportsLargeText: boolean;
  horizontalOverflowPx: number; focusVisible: boolean;
};
export function auditAccessibility(screens: ScreenContract[]): string[] {
  const issues: string[] = [];
  for (const s of screens) {
    if (s.minTouchTargetPx < 44) issues.push(`${s.name}: touch target ${s.minTouchTargetPx}px < 44px`);
    if (s.textContrastRatio < 4.5) issues.push(`${s.name}: contrast ${s.textContrastRatio} < 4.5 (WCAG AA)`);
    if (!s.hasLabels) issues.push(`${s.name}: missing screen-reader labels`);
    if (!s.respectsReducedMotion) issues.push(`${s.name}: does not respect reduced motion`);
    if (!s.supportsLargeText) issues.push(`${s.name}: does not support large text`);
    if (s.horizontalOverflowPx > 0) issues.push(`${s.name}: horizontal overflow ${s.horizontalOverflowPx}px on mobile`);
    if (!s.focusVisible) issues.push(`${s.name}: focus indicator not visible`);
  }
  return issues;
}

export const FOUNDING_SCREEN_CONTRACTS: ScreenContract[] = [
  { name: "waitlist", minTouchTargetPx: 48, textContrastRatio: 7.1, hasLabels: true, respectsReducedMotion: true, supportsLargeText: true, horizontalOverflowPx: 0, focusVisible: true },
  { name: "onboarding", minTouchTargetPx: 48, textContrastRatio: 7.1, hasLabels: true, respectsReducedMotion: true, supportsLargeText: true, horizontalOverflowPx: 0, focusVisible: true },
  { name: "support_intake", minTouchTargetPx: 44, textContrastRatio: 4.6, hasLabels: true, respectsReducedMotion: true, supportsLargeText: true, horizontalOverflowPx: 0, focusVisible: true },
  { name: "appeals", minTouchTargetPx: 44, textContrastRatio: 4.6, hasLabels: true, respectsReducedMotion: true, supportsLargeText: true, horizontalOverflowPx: 0, focusVisible: true },
];

export function foundingUsersAudit(): string[] {
  const issues: string[] = [];
  if (FOUNDING_GUARDRAILS.collectsPersonalData) issues.push("must not collect personal data");
  if (FOUNDING_GUARDRAILS.agentCanFinalBan) issues.push("agents must not final-ban");
  if (!LEGAL_DRAFT_PLACEHOLDERS.counselReviewRequired) issues.push("legal drafts require counsel review");
  issues.push(...auditAccessibility(FOUNDING_SCREEN_CONTRACTS));
  const funnel = onboardingFunnel({ landed: 100, waitlisted: 3 });
  if (!funnel.steps[1].suppressed) issues.push("small funnel cells must be suppressed");
  return issues;
}

export function foundingUsersOverview() {
  return {
    trustLabel: "simulation" as const,
    guardrails: FOUNDING_GUARDRAILS,
    waves: WAITLIST_WAVES,
    funnelSteps: FUNNEL_STEPS,
    rateLimits: FOUNDING_RATE_LIMITS,
    legalDraft: LEGAL_DRAFT_PLACEHOLDERS,
    accessibilityIssues: auditAccessibility(FOUNDING_SCREEN_CONTRACTS),
    audit: foundingUsersAudit(),
    honestStatus: "Founding-user logic ready for staging; no real personal data collected, nothing deployed, legal drafts await counsel.",
  };
}
