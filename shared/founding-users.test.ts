import { describe, expect, it } from "vitest";
import {
  appealWindow, assignWaitlistWaves, auditAccessibility, checkRateLimit,
  FOUNDING_RATE_LIMITS, foundingUsersAudit, foundingUsersOverview, intakeFeedback,
  issueInvite, LEGAL_DRAFT_PLACEHOLDERS, moderationQueue, onboardingFunnel,
  prioritizeIntake, redeemInvite, redactIntakeText, validateModAction, validateWaitlistEntry,
} from "./founding-users";

describe("founding users readiness", () => {
  it("waitlist rejects contact info as handle, accepts pseudonyms", () => {
    expect(validateWaitlistEntry({ handle: "fayetteville_founder", interests: ["chess"], joinedDay: 0, consentToContact: true })).toEqual([]);
    expect(validateWaitlistEntry({ handle: "a@b.com", interests: [], joinedDay: 0, consentToContact: false }).length).toBeGreaterThan(0);
    expect(validateWaitlistEntry({ handle: "ok_handle", interests: ["x@y.com"], joinedDay: 0, consentToContact: false }).length).toBeGreaterThan(0);
  });

  it("waves admit in join order only when open, overflow waits, nothing promised", () => {
    const entries = Array.from({ length: 60 }, (_, i) => ({ handle: `user_${i}`, interests: [], joinedDay: i, consentToContact: true }));
    const day0 = assignWaitlistWaves(entries, 0);
    expect(day0.waves[0].admitted).toHaveLength(50);
    expect(day0.waves[1].open).toBe(false);
    expect(day0.waiting).toHaveLength(10);
    expect(day0.promised).toBe(false);
    const day14 = assignWaitlistWaves(entries, 14);
    expect(day14.waiting).toHaveLength(0);
  });

  it("invites are single-use and expire", () => {
    const inv = issueInvite("user_1", 1, 0);
    const ok = redeemInvite(inv, "user_1", 3);
    expect(ok.ok).toBe(true);
    expect(redeemInvite(ok.invite, "user_2", 3).ok).toBe(false);
    expect(redeemInvite(inv, "user_1", 99).reason).toContain("expired");
  });

  it("funnel suppresses small cells and carries no identifiers", () => {
    const f = onboardingFunnel({ landed: 200, waitlisted: 80, invited: 3, account_created: 2 });
    expect(f.containsIdentifiers).toBe(false);
    expect(f.steps[1].conversionFromPrevPct).toBe(40);
    expect(f.steps[2].suppressed).toBe(true);
    expect(f.steps[2].count).toBeNull();
    expect(f.steps[3].conversionFromPrevPct).toBeNull();
  });

  it("intake redacts email, phone, secrets and prioritizes by severity", () => {
    const { text, redactions } = redactIntakeText("mail me a@b.com or 479-555-1234 key sk-abcdefghijklmnop");
    expect(text).not.toContain("a@b.com");
    expect(text).not.toContain("479-555-1234");
    expect(redactions).toBeGreaterThanOrEqual(3);
    const low = intakeFeedback({ category: "idea", severity: 1, text: "dark mode please", submittedDay: 0 });
    const urgent = intakeFeedback({ category: "safety", severity: 4, text: "scam in chat", submittedDay: 5 });
    expect(prioritizeIntake([low, urgent, urgent]).map((i) => i.id)).toEqual([urgent.id, low.id]);
    expect(urgent.slaHours).toBe(4);
  });

  it("moderation: agents suggest, humans decide suspend/ban; appeals have window", () => {
    const q = moderationQueue([
      { id: "r1", reason: "spam", reportedDay: 0, priorStrikes: 0 },
      { id: "r2", reason: "child_safety", reportedDay: 1, priorStrikes: 0 },
    ]);
    expect(q[0].id).toBe("r2");
    expect(q[0].agentCanFinalBan).toBe(false);
    expect(validateModAction({ action: "ban", decidedBy: "agent", humanApproved: true }).length).toBeGreaterThan(0);
    expect(validateModAction({ action: "ban", decidedBy: "human", humanApproved: true })).toEqual([]);
    expect(validateModAction({ action: "hide_content", decidedBy: "agent", humanApproved: false })).toEqual([]);
    expect(appealWindow(0, 10).withinWindow).toBe(true);
    expect(appealWindow(0, 31).withinWindow).toBe(false);
  });

  it("legal placeholders are drafts for counsel, not legal advice", () => {
    expect(LEGAL_DRAFT_PLACEHOLDERS.status).toContain("not_legal_advice");
    expect(LEGAL_DRAFT_PLACEHOLDERS.counselReviewRequired).toBe(true);
    expect(LEGAL_DRAFT_PLACEHOLDERS.termsSections.every((s) => s.startsWith("[COUNSEL]"))).toBe(true);
  });

  it("rate limits block bursts with retry-after", () => {
    const rule = FOUNDING_RATE_LIMITS.find((r) => r.action === "waitlist_join")!;
    expect(checkRateLimit(rule, [0, 10], 20).allowed).toBe(true);
    const blocked = checkRateLimit(rule, [0, 10, 20], 30);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMinutes).toBeGreaterThan(0);
    expect(checkRateLimit(rule, [0, 10, 20], 200).allowed).toBe(true);
  });

  it("accessibility audit flags small targets, low contrast, overflow", () => {
    const issues = auditAccessibility([{ name: "x", minTouchTargetPx: 32, textContrastRatio: 3, hasLabels: false, respectsReducedMotion: false, supportsLargeText: false, horizontalOverflowPx: 12, focusVisible: false }]);
    expect(issues.length).toBe(7);
    expect(foundingUsersAudit()).toEqual([]);
    expect(foundingUsersOverview().honestStatus).toContain("nothing deployed");
  });
});
