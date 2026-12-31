import test from "node:test";
import assert from "node:assert/strict";
import { validateEvidenceManifest } from "./evidence-manifest.mjs";

const validManifest = () => ({
  bundleId: "EVIDENCE-2026-001",
  createdAt: "2026-12-31T15:00:00.000Z",
  purpose: "Release verification evidence",
  items: [{
    id: "EV-001",
    path: "reports/ci-run.json",
    mediaType: "application/json",
    source: "GitHub Actions run 12345",
    sha256: "a".repeat(64),
    classification: "internal",
  }],
});

test("accepts a complete evidence manifest", () => {
  assert.deepEqual(validateEvidenceManifest(validManifest()), { valid: true, errors: [] });
});

test("rejects non-object input and missing evidence items", () => {
  assert.equal(validateEvidenceManifest(null).valid, false);
  assert.ok(validateEvidenceManifest({ bundleId: "B" }).errors.some((e) => e.includes("items")));
});

test("requires unique evidence item IDs", () => {
  const manifest = validManifest();
  manifest.items.push({ ...manifest.items[0] });
  assert.ok(validateEvidenceManifest(manifest).errors.some((e) => e.includes("unique")));
});

test("rejects absolute paths, traversal, and backslash paths", () => {
  for (const path of ["/etc/passwd", "../secret.txt", "reports/../../secret", "reports\\secret.txt"]) {
    const manifest = validManifest();
    manifest.items[0].path = path;
    assert.ok(validateEvidenceManifest(manifest).errors.some((e) => e.includes("safe relative path")), path);
  }
});

test("requires a lowercase 64-character SHA-256 digest", () => {
  const manifest = validManifest();
  manifest.items[0].sha256 = "A".repeat(64);
  assert.ok(validateEvidenceManifest(manifest).errors.some((e) => e.includes("sha256")));
});

test("requires a recognized information classification", () => {
  const manifest = validManifest();
  manifest.items[0].classification = "secret";
  assert.ok(validateEvidenceManifest(manifest).errors.some((e) => e.includes("classification")));
});

test("requires source, media type, and valid creation timestamp", () => {
  const manifest = validManifest();
  manifest.createdAt = "not-a-date";
  manifest.items[0].source = "";
  manifest.items[0].mediaType = "";
  const result = validateEvidenceManifest(manifest);
  assert.ok(result.errors.some((e) => e.includes("createdAt")));
  assert.ok(result.errors.some((e) => e.includes("source")));
  assert.ok(result.errors.some((e) => e.includes("mediaType")));
});
