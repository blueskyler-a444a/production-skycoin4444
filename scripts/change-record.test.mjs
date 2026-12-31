import test from "node:test";
import assert from "node:assert/strict";
import { validateChangeRecord } from "./change-record.mjs";

const validChange = () => ({
  changeId: "CHG-2026-001",
  summary: "Introduce bounded upstream request timeouts",
  requester: "service-team",
  owner: "platform-owner",
  environment: "staging",
  riskLevel: "medium",
  status: "proposed",
  plannedStart: "2027-01-05T10:00:00.000Z",
  plannedEnd: "2027-01-05T11:00:00.000Z",
  implementationPlan: "Deploy behind a disabled-by-default flag.",
  rollbackPlan: "Disable the flag and restore the prior configuration.",
  validationPlan: "Run smoke tests and inspect error-rate metrics.",
  approvals: [{
    role: "service-owner",
    approver: "owner@example.invalid",
    decision: "pending",
    decidedAt: "2026-12-31T15:00:00.000Z",
  }],
});

test("accepts a complete proposed change without treating it as authorization", () => {
  assert.deepEqual(validateChangeRecord(validChange()), { valid: true, errors: [] });
});

test("rejects non-object input and missing required fields", () => {
  assert.equal(validateChangeRecord(null).valid, false);
  const change = validChange();
  change.rollbackPlan = "";
  assert.ok(validateChangeRecord(change).errors.some((e) => e.includes("rollbackPlan")));
});

test("requires a valid risk level and ordered maintenance window", () => {
  const change = validChange();
  change.riskLevel = "urgent";
  change.plannedEnd = change.plannedStart;
  const result = validateChangeRecord(change);
  assert.ok(result.errors.some((e) => e.includes("riskLevel")));
  assert.ok(result.errors.some((e) => e.includes("plannedEnd")));
});

test("requires unique approval roles and valid decisions", () => {
  const change = validChange();
  change.approvals.push({ ...change.approvals[0], approver: "second@example.invalid", decision: "maybe" });
  const result = validateChangeRecord(change);
  assert.ok(result.errors.some((e) => e.includes("role must be unique")));
  assert.ok(result.errors.some((e) => e.includes("decision is invalid")));
});

test("prevents approved or scheduled status without an approved decision", () => {
  const change = validChange();
  change.status = "scheduled";
  assert.ok(validateChangeRecord(change).errors.some((e) => e.includes("approved decision")));
  change.approvals[0].decision = "approved";
  assert.equal(validateChangeRecord(change).valid, true);
});

test("requires implementation and post-change evidence for completion", () => {
  const change = validChange();
  change.status = "completed";
  change.approvals[0].decision = "approved";
  const result = validateChangeRecord(change);
  assert.ok(result.errors.some((e) => e.includes("implementationEvidence")));
  assert.ok(result.errors.some((e) => e.includes("postChangeVerification")));
  change.implementationEvidence = "Deployment record CHG-2027-001";
  change.postChangeVerification = "Smoke test report QA-001";
  assert.equal(validateChangeRecord(change).valid, true);
});

test("requires rollback evidence for rolled-back changes", () => {
  const change = validChange();
  change.status = "rolled_back";
  assert.ok(validateChangeRecord(change).errors.some((e) => e.includes("rollbackEvidence")));
  change.rollbackEvidence = "Rollback record RB-001";
  assert.equal(validateChangeRecord(change).valid, true);
});
