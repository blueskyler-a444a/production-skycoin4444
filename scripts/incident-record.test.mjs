import test from "node:test";
import assert from "node:assert/strict";
import { validateIncidentRecord } from "./incident-record.mjs";

const validRecord = () => ({
  id: "INC-2026-001",
  title: "API availability degradation",
  severity: "SEV2",
  status: "investigating",
  detectedAt: "2026-12-31T13:00:00.000Z",
  summary: "Elevated API errors reported by monitoring.",
  affectedServices: ["api"],
  timeline: [
    { at: "2026-12-31T13:00:00.000Z", action: "Alert received." },
    { at: "2026-12-31T13:05:00.000Z", action: "Investigation started." },
  ],
  owner: "on-call",
  followUpActions: [
    { action: "Review error trend", owner: "platform", dueAt: "2027-01-02T12:00:00.000Z" },
  ],
});

test("accepts a complete investigating incident record", () => {
  assert.deepEqual(validateIncidentRecord(validRecord()), { valid: true, errors: [] });
});

test("rejects invalid identifiers, severity, status, and timestamps", () => {
  const record = validRecord();
  record.id = "!";
  record.severity = "SEV0";
  record.status = "unknown";
  record.detectedAt = "not-a-date";
  const result = validateIncidentRecord(record);
  assert.equal(result.valid, false);
  assert.ok(result.errors.length >= 4);
});

test("requires a timeline and affected service list", () => {
  const record = validRecord();
  record.timeline = [];
  record.affectedServices = [];
  const result = validateIncidentRecord(record);
  assert.ok(result.errors.some((item) => item.includes("timeline")));
  assert.ok(result.errors.some((item) => item.includes("affectedServices")));
});

test("requires resolution details for resolved and closed incidents", () => {
  const record = validRecord();
  record.status = "resolved";
  const result = validateIncidentRecord(record);
  assert.ok(result.errors.some((item) => item.includes("resolvedAt")));
  assert.ok(result.errors.some((item) => item.includes("resolutionSummary")));
});

test("validates follow-up action owners and due dates", () => {
  const record = validRecord();
  record.followUpActions = [{ action: "Fix regression", owner: "", dueAt: "tomorrow" }];
  const result = validateIncidentRecord(record);
  assert.ok(result.errors.some((item) => item.includes("followUpActions")));
});

test("fails closed for non-object input", () => {
  assert.equal(validateIncidentRecord(null).valid, false);
  assert.equal(validateIncidentRecord([]).valid, false);
});
