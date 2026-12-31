import test from "node:test";
import assert from "node:assert/strict";
import { classifyFile, countText, calculateLineRatios, buildReport, reconcileReport, validateReportSchema, buildCountingPolicy, fingerprintCountingPolicy, checkBaselineCompatibility, buildLocDelta, buildFileAttribution, buildLocTrend } from "./loc-audit.mjs";

test("counts LF, CRLF, blank, and final newline correctly", () => {
  assert.deepEqual(countText("alpha\n\n beta\n"), {
    physicalLines: 3, nonblankLines: 2, blankLines: 1,
  });
  assert.deepEqual(countText("alpha\r\nbeta"), {
    physicalLines: 2, nonblankLines: 2, blankLines: 0,
  });
  assert.deepEqual(countText(""), {
    physicalLines: 0, nonblankLines: 0, blankLines: 0,
  });
});

test("classifies authored source, tests, docs, and exclusions", () => {
  assert.equal(classifyFile("server/index.ts"), "source");
  assert.equal(classifyFile("scripts/loc-audit.test.mjs"), "tests");
  assert.equal(classifyFile("README.md"), "documentation");
  assert.equal(classifyFile("node_modules/pkg/index.js"), "excluded-generated");
  assert.equal(classifyFile("pnpm-lock.yaml"), "excluded-metadata");
  assert.equal(classifyFile("public/logo.png"), "excluded-binary");
  assert.equal(classifyFile("tsconfig.json"), "configuration");
});

test("maps repository extensions to explicit language labels", async () => {
  const { classifyLanguage } = await import("./loc-audit.mjs");
  assert.equal(classifyLanguage("src/App.tsx"), "TypeScript JSX");
  assert.equal(classifyLanguage("server/db/schema.sql"), "SQL");
  assert.equal(classifyLanguage("README.md"), "Markdown");
  assert.equal(classifyLanguage("vite.config.ts"), "TypeScript");
  assert.equal(classifyLanguage("Dockerfile"), "Dockerfile");
  assert.equal(classifyLanguage("assets/unknown.xyz"), "Other");
});

test("calculates aggregate blank and nonblank line ratios safely", () => {
  assert.deepEqual(calculateLineRatios({
    files: 2, physicalLines: 10, nonblankLines: 7, blankLines: 3,
  }), {
    files: 2, physicalLines: 10, nonblankLines: 7, blankLines: 3,
    blankLineRatio: 0.3, nonblankLineRatio: 0.7,
  });
  assert.deepEqual(calculateLineRatios({
    files: 0, physicalLines: 0, nonblankLines: 0, blankLines: 0,
  }), {
    files: 0, physicalLines: 0, nonblankLines: 0, blankLines: 0,
    blankLineRatio: 0, nonblankLineRatio: 0,
  });
});

test("reconciles category, language, and overall LOC totals", () => {
  const report = buildReport(["scripts/loc-audit.test.mjs", "scripts/loc-audit.mjs"]);
  assert.deepEqual(report.reconciliation, {
    consistent: true,
    dimensions: ["files", "physicalLines", "nonblankLines", "blankLines"],
    mismatches: [],
  });
});

test("detects a category total mismatch", () => {
  const report = {
    categories: { source: { files: 1, physicalLines: 2, nonblankLines: 2, blankLines: 0 } },
    languages: { JavaScript: { files: 1, physicalLines: 2, nonblankLines: 2, blankLines: 0 } },
    total: { files: 1, physicalLines: 3, nonblankLines: 2, blankLines: 1 },
  };
  const result = reconcileReport(report);
  assert.equal(result.consistent, false);
  assert.ok(result.mismatches.includes("category totals do not match overall totals"));
});

test("validates the LOC report schema and rejects malformed totals", () => {
  const valid = buildReport(["scripts/loc-audit.test.mjs", "scripts/loc-audit.mjs"]);
  assert.deepEqual(validateReportSchema(valid), { valid: true, errors: [] });

  const invalid = {
    ...valid,
    filesCounted: -1,
    total: { ...valid.total, blankLineRatio: 1.5 },
  };
  const result = validateReportSchema(invalid);
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes("filesCounted must be a nonnegative safe integer"));
  assert.ok(result.errors.includes("total.blankLineRatio must be a finite number from 0 to 1"));
});

test("counting policy fingerprint is deterministic and changes with policy", () => {
  const policy = buildCountingPolicy();
  const first = fingerprintCountingPolicy(policy);
  assert.match(first, /^[a-f0-9]{64}$/);
  assert.equal(fingerprintCountingPolicy(buildCountingPolicy()), first);
  assert.notEqual(fingerprintCountingPolicy({ ...policy, policyVersion: 2 }), first);
});

test("report carries a valid counting policy fingerprint", () => {
  const report = buildReport(["scripts/loc-audit.mjs"]);
  assert.equal(report.countingPolicyFingerprint, fingerprintCountingPolicy());
  assert.deepEqual(validateReportSchema(report), { valid: true, errors: [] });
});

test("allows baseline comparison only when schema and counting policy match", () => {
  const current = buildReport(["scripts/loc-audit.mjs"]);
  const baseline = { ...buildReport(["scripts/loc-audit.test.mjs"]), commit: "abc123" };
  const compatible = checkBaselineCompatibility(current, baseline);
  assert.equal(compatible.compatible, true);
  assert.deepEqual(compatible.reasons, []);
  assert.equal(compatible.baselineCommit, "abc123");
});

test("blocks baseline comparison when counting policy differs", () => {
  const current = buildReport(["scripts/loc-audit.mjs"]);
  const baseline = {
    ...current,
    countingPolicyFingerprint: "0".repeat(64),
  };
  const result = checkBaselineCompatibility(current, baseline);
  assert.equal(result.compatible, false);
  assert.ok(result.reasons.includes("counting policy fingerprints differ"));
});

test("blocks malformed baseline reports", () => {
  const current = buildReport(["scripts/loc-audit.mjs"]);
  const result = checkBaselineCompatibility(current, { schemaVersion: 2 });
  assert.equal(result.compatible, false);
  assert.ok(result.reasons.includes("baseline report schema is invalid"));
});

test("builds signed total and category LOC deltas for compatible reports", () => {
  const baseline = buildReport(["scripts/loc-audit.test.mjs"]);
  const current = buildReport(["scripts/loc-audit.test.mjs", "scripts/loc-audit.mjs"]);
  const result = buildLocDelta(current, baseline);
  assert.equal(result.comparable, true);
  assert.equal(result.delta.total.files, 1);
  assert.ok(result.delta.total.physicalLines > 0);
  assert.equal(result.delta.categories.source.files, 1);
  assert.equal(result.delta.categories.tests.files, 0);
});

test("does not calculate LOC deltas across incompatible policies", () => {
  const current = buildReport(["scripts/loc-audit.mjs"]);
  const baseline = {
    ...current,
    countingPolicyFingerprint: "f".repeat(64),
  };
  const result = buildLocDelta(current, baseline);
  assert.equal(result.comparable, false);
  assert.equal(result.delta, null);
  assert.ok(result.compatibility.reasons.includes("counting policy fingerprints differ"));
});

test("attributes files added, removed, and changed between compatible reports", () => {
  const before = {
    "src/old.ts": { category: "source", language: "TypeScript", files: 1, physicalLines: 3, nonblankLines: 2, blankLines: 1 },
    "src/edit.ts": { category: "source", language: "TypeScript", files: 1, physicalLines: 2, nonblankLines: 2, blankLines: 0 },
  };
  const after = {
    "src/new.ts": { category: "source", language: "TypeScript", files: 1, physicalLines: 4, nonblankLines: 4, blankLines: 0 },
    "src/edit.ts": { category: "source", language: "TypeScript", files: 1, physicalLines: 5, nonblankLines: 4, blankLines: 1 },
  };
  const result = buildFileAttribution(after, before);
  assert.deepEqual(result.added.map((row) => row.path), ["src/new.ts"]);
  assert.deepEqual(result.removed.map((row) => row.path), ["src/old.ts"]);
  assert.equal(result.changed.length, 1);
  assert.equal(result.changed[0].path, "src/edit.ts");
  assert.equal(result.changed[0].delta.physicalLines, 3);
});

test("report includes per-file counts and rejects unsafe file paths", () => {
  const report = buildReport(["scripts/loc-audit.mjs"]);
  assert.equal(report.schemaVersion, 3);
  assert.equal(report.files["scripts/loc-audit.mjs"].files, 1);
  assert.deepEqual(validateReportSchema(report), { valid: true, errors: [] });
  const invalid = { ...report, files: { "../outside.ts": report.files["scripts/loc-audit.mjs"] } };
  assert.equal(validateReportSchema(invalid).valid, false);
});


test("builds chronological LOC trend snapshots from compatible reports", () => {
  const first = { ...buildReport(["scripts/loc-audit.mjs"]), commit: "commit-b", generatedAt: "2026-12-30T12:00:00Z" };
  const second = { ...buildReport(["scripts/loc-audit.mjs", "scripts/loc-audit.test.mjs"]), commit: "commit-a", generatedAt: "2026-12-31T12:00:00Z" };
  const result = buildLocTrend([second, first]);
  assert.equal(result.valid, true);
  assert.equal(result.schemaVersion, 1);
  assert.deepEqual(result.snapshots.map((row) => row.commit), ["commit-b", "commit-a"]);
  assert.equal(result.snapshots[0].total.files, 1);
  assert.equal(result.snapshots[1].total.files, 2);
});

test("rejects empty, malformed, and incompatible LOC trend inputs", () => {
  assert.equal(buildLocTrend([]).valid, false);
  const valid = { ...buildReport(["scripts/loc-audit.mjs"]), commit: "abc", generatedAt: "2026-12-31T12:00:00Z" };
  assert.equal(buildLocTrend([{ ...valid, generatedAt: "not-a-date" }]).valid, false);
  assert.equal(buildLocTrend([{ ...valid, countingPolicyFingerprint: "0".repeat(64) }, valid]).valid, false);
  assert.equal(buildLocTrend([{ ...valid, commit: "" }]).valid, false);
});
