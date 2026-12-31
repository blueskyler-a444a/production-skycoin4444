import test from "node:test";
import assert from "node:assert/strict";
import { evaluateReleaseEvidence } from "./release-evidence-gate.mjs";

const validEvidence = () => ({
  commitSha: "abc123",
  build: { status: "passed", commitSha: "abc123", runUrl: "https://ci.example.test/build/1" },
  tests: { status: "passed", commitSha: "abc123", runUrl: "https://ci.example.test/tests/1" },
  sentry: {
    openCriticalErrors: 0,
    checkedAt: "2026-12-31T12:00:00.000Z",
    dashboardUrl: "https://sentry.example.test/projects/demo",
  },
  deployment: {
    environment: "production",
    status: "succeeded",
    commitSha: "abc123",
    url: "https://example.test",
  },
});

test("accepts complete matching evidence for human review only", () => {
  const result = evaluateReleaseEvidence(validEvidence());
  assert.equal(result.status, "eligible-for-human-review");
  assert.deepEqual(result.blockers, []);
  assert.match(result.note, /does not authenticate evidence/);
});

test("blocks if the build or tests do not match the release commit", () => {
  const evidence = validEvidence();
  evidence.build.commitSha = "old-build";
  evidence.tests.status = "failed";
  const result = evaluateReleaseEvidence(evidence);
  assert.equal(result.status, "blocked");
  assert.ok(result.blockers.some((item) => item.includes("build commitSha")));
  assert.ok(result.blockers.some((item) => item.includes("tests status")));
});

test("blocks while critical Sentry errors remain open", () => {
  const evidence = validEvidence();
  evidence.sentry.openCriticalErrors = 1;
  const result = evaluateReleaseEvidence(evidence);
  assert.equal(result.status, "blocked");
  assert.ok(result.blockers.some((item) => item.includes("openCriticalErrors")));
});

test("blocks if production deployment is absent or points to another commit", () => {
  const evidence = validEvidence();
  evidence.deployment.commitSha = "different";
  const result = evaluateReleaseEvidence(evidence);
  assert.equal(result.status, "blocked");
  assert.ok(result.blockers.some((item) => item.includes("deployed commitSha")));
});

test("fails closed for malformed input", () => {
  assert.equal(evaluateReleaseEvidence(null).status, "blocked");
  assert.equal(evaluateReleaseEvidence([]).status, "blocked");
});
