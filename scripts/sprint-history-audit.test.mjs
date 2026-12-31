import test from "node:test";
import assert from "node:assert/strict";
import { auditSprintHistory, extractSprintClaims } from "./sprint-history-audit.mjs";

test("extracts individual and ranged sprint claims", () => {
  assert.deepEqual(extractSprintClaims("Sprint 106 and Sprints 517–616"), [
    { start: 106, end: 106 },
    { start: 517, end: 616 },
  ]);
});

test("does not classify merged PR titles as completed sprints", () => {
  const result = auditSprintHistory([{
    number: 12,
    title: "Sprint 7: add example",
    state: "closed",
    merged_at: "2026-01-01T00:00:00Z",
    base: { ref: "main" },
    head: { ref: "feature" },
  }], { first: 7, last: 7 });
  assert.equal(result.sprints[0].status, "merged_claim_requires_code_test_review_evidence");
  assert.match(result.completionWarning, /No sprint is marked complete/);
});

test("marks overlapping sprint claims ambiguous", () => {
  const result = auditSprintHistory([
    { number: 20, title: "Sprint 106: rewards", state: "closed", merged_at: "2026-01-01" },
    { number: 21, title: "Sprint 106: market data", state: "closed", merged_at: "2026-01-02" },
  ], { first: 106, last: 106 });
  assert.equal(result.sprints[0].status, "duplicate_or_ambiguous_claims");
  assert.deepEqual(result.sprints[0].pullRequests, [20, 21]);
});

test("keeps roadmap-only claims distinct from implementation claims", () => {
  const result = auditSprintHistory([
    { number: 30, title: "Sprints 517-616: development program roadmap", state: "open", draft: true },
  ], { first: 517, last: 518 });
  assert.equal(result.sprints[0].status, "roadmap_or_program_claim_only");
  assert.equal(result.sprints[1].status, "roadmap_or_program_claim_only");
});

test("marks open and closed-unmerged claims as unverified", () => {
  const result = auditSprintHistory([
    { number: 1, title: "Sprint 1: inventory", state: "open", draft: true },
    { number: 2, title: "Sprint 2: routes", state: "closed", merged_at: null },
  ], { first: 1, last: 2 });
  assert.equal(result.sprints[0].status, "open_draft_unverified");
  assert.equal(result.sprints[1].status, "closed_without_merge");
});

test("reports sprint numbers with no pull-request title claim", () => {
  const result = auditSprintHistory([], { first: 1, last: 3 });
  assert.deepEqual(result.sprints.map((item) => item.status), Array(3).fill("no_pull_request_title_claim_found"));
});

test("rejects invalid input ranges", () => {
  assert.throws(() => auditSprintHistory({}, { first: 1, last: 2 }), /array/);
  assert.throws(() => auditSprintHistory([], { first: 5, last: 2 }), /range/);
});
