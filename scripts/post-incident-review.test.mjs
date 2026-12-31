import test from "node:test";
import assert from "node:assert/strict";
import { validatePostIncidentReview } from "./post-incident-review.mjs";

const validReview = () => ({
  incidentId: "INC-2026-001",
  title: "API availability degradation",
  reviewedAt: "2026-12-31T16:00:00.000Z",
  summary: "A dependency failure increased API errors.",
  impact: "Some requests failed or were delayed.",
  timeline: [{ at: "2026-12-31T13:00:00.000Z", event: "Alert received." }],
  contributingFactors: ["Dependency timeout behavior lacked a bounded fallback."],
  whatWentWell: ["Monitoring detected the error increase."],
  whatWentPoorly: ["The dependency owner was not listed in the service catalog."],
  actionItems: [{
    action: "Add dependency owner and fallback test.",
    owner: "platform",
    dueAt: "2027-01-07T00:00:00.000Z",
    status: "open",
  }],
});

test("accepts a complete post-incident review", () => {
  assert.deepEqual(validatePostIncidentReview(validReview()), { valid: true, errors: [] });
});

test("rejects non-object input", () => {
  assert.equal(validatePostIncidentReview(null).valid, false);
  assert.equal(validatePostIncidentReview([]).valid, false);
});

test("requires impact, summary, and a valid review timestamp", () => {
  const review = validReview();
  review.impact = "";
  review.summary = " ";
  review.reviewedAt = "not-a-date";
  const result = validatePostIncidentReview(review);
  assert.ok(result.errors.some((error) => error.includes("impact")));
  assert.ok(result.errors.some((error) => error.includes("summary")));
  assert.ok(result.errors.some((error) => error.includes("reviewedAt")));
});

test("requires at least one well-formed timeline event", () => {
  const review = validReview();
  review.timeline = [{ at: "bad", event: "" }];
  const result = validatePostIncidentReview(review);
  assert.ok(result.errors.some((error) => error.includes("timeline[0].at")));
  assert.ok(result.errors.some((error) => error.includes("timeline[0].event")));
});

test("requires learning sections to be arrays of non-empty text", () => {
  const review = validReview();
  review.contributingFactors = [" "];
  review.whatWentWell = "monitoring";
  review.whatWentPoorly = [];
  const result = validatePostIncidentReview(review);
  assert.ok(result.errors.some((error) => error.includes("contributingFactors")));
  assert.ok(result.errors.some((error) => error.includes("whatWentWell")));
  assert.ok(result.errors.some((error) => error.includes("whatWentPoorly")));
});

test("validates action owners, due dates, and statuses", () => {
  const review = validReview();
  review.actionItems = [{ action: "Fix", owner: "", dueAt: "tomorrow", status: "unknown" }];
  const result = validatePostIncidentReview(review);
  assert.ok(result.errors.some((error) => error.includes("owner")));
  assert.ok(result.errors.some((error) => error.includes("dueAt")));
  assert.ok(result.errors.some((error) => error.includes("status")));
});

test("allows an empty action list when no follow-up is warranted", () => {
  const review = validReview();
  review.actionItems = [];
  assert.equal(validatePostIncidentReview(review).valid, true);
});
