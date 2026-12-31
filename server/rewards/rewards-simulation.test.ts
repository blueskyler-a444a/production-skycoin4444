import { describe, expect, it } from "vitest";
import { RewardsSimulationLedger } from "./rewards-simulation";

describe("RewardsSimulationLedger (test-only)", () => {
  it("uses server policy, ignores client point totals, and starts pending", () => {
    const ledger = new RewardsSimulationLedger();
    const result = ledger.submit({
      idempotencyKey: "lesson:acct_01:001",
      accountRef: "acct_01",
      activityCode: "learning_lesson_complete",
      pointsDelta: 999999,
    });
    expect(result.event.pointsDelta).toBe(10);
    expect(result.event.status).toBe("pending");
  });

  it("credits a duplicate idempotency key only once", () => {
    const ledger = new RewardsSimulationLedger();
    const input = { idempotencyKey: "lesson:acct_01:002", accountRef: "acct_01", activityCode: "learning_lesson_complete" };
    const first = ledger.submit(input);
    const second = ledger.submit(input);
    expect(first.duplicate).toBe(false);
    expect(second.duplicate).toBe(true);
    expect(second.event.eventId).toBe(first.event.eventId);
    expect(ledger.history("acct_01")).toHaveLength(1);
  });

  it("rejects unknown activities and malformed references", () => {
    const ledger = new RewardsSimulationLedger();
    expect(() => ledger.submit({ idempotencyKey: "unknown:acct_01", accountRef: "acct_01", activityCode: "admin_override" })).toThrow("unknown_activity");
    expect(() => ledger.submit({ idempotencyKey: "bad", accountRef: "acct_01", activityCode: "learning_lesson_complete" })).toThrow("invalid_idempotency_key");
  });

  it("enforces daily caps per account and activity", () => {
    const ledger = new RewardsSimulationLedger();
    for (let i = 1; i <= 3; i++) ledger.submit({ idempotencyKey: `lesson:acct_01:00${i}`, accountRef: "acct_01", activityCode: "learning_lesson_complete" });
    expect(() => ledger.submit({ idempotencyKey: "lesson:acct_01:004", accountRef: "acct_01", activityCode: "learning_lesson_complete" })).toThrow("daily_cap_exceeded");
  });

  it("supports pending approval and rejection with reviewer audit fields", () => {
    const ledger = new RewardsSimulationLedger();
    const pending = ledger.submit({ idempotencyKey: "help:acct_01:001", accountRef: "acct_01", activityCode: "community_helpful_post" }).event;
    const approved = ledger.review(pending.eventId, "approve", "admin_01", "verified");
    expect(approved.status).toBe("approved");
    expect(approved.reviewerRef).toBe("admin_01");
    expect(ledger.approvedBalance("acct_01")).toBe(5);

    const second = ledger.submit({ idempotencyKey: "help:acct_01:002", accountRef: "acct_01", activityCode: "community_helpful_post" }).event;
    expect(ledger.review(second.eventId, "reject", "admin_01", "policy_violation").status).toBe("rejected");
    expect(ledger.approvedBalance("acct_01")).toBe(5);
  });

  it("reverses an approval exactly once and preserves the audit trail", () => {
    const ledger = new RewardsSimulationLedger();
    const event = ledger.submit({ idempotencyKey: "bug:acct_01:001", accountRef: "acct_01", activityCode: "bug_report_accepted" }).event;
    ledger.review(event.eventId, "approve", "admin_01", "verified");
    const reversal = ledger.reverse(event.eventId, "admin_01", "duplicate_evidence");
    expect(reversal.pointsDelta).toBe(-20);
    expect(reversal.reversesEventId).toBe(event.eventId);
    expect(ledger.approvedBalance("acct_01")).toBe(-20);
    expect(() => ledger.reverse(event.eventId, "admin_01", "again")).toThrow("event_not_approved");
  });

  it("exports only pseudonymous account references and rejects repeat reviews", () => {
    const ledger = new RewardsSimulationLedger();
    const event = ledger.submit({ idempotencyKey: "language:acct_01:001", accountRef: "acct_01", activityCode: "language_exchange_session" }).event;
    ledger.review(event.eventId, "admin_01", "approve", "verified");
    expect(ledger.exportPseudonymous()[0].accountRef).toBe("acct_01");
    expect(() => ledger.review(event.eventId, "admin_01", "approve", "again")).toThrow("event_not_pending");
  });
});
