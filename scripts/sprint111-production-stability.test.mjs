import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("production smoke verification covers all critical user-facing routes", () => {
  const smoke = read("scripts/smoke-verify.mjs");
  for (const path of ["/", "/login", "/marketplace", "/trading", "/trade-room"]) {
    assert.ok(smoke.includes(`'${path}'`), `missing smoke route ${path}`);
  }
  for (const endpoint of ["/api/live", "/api/ready", "/api/health", "/api/runtime-config"]) {
    assert.ok(smoke.includes(`get('${endpoint}')`), `missing API check ${endpoint}`);
  }
});

test("smoke checks fail closed on financial and PGP feature flags", () => {
  const smoke = read("scripts/smoke-verify.mjs");
  assert.match(smoke, /financialFeaturesEnabled !== false/);
  assert.match(smoke, /pgpRegistrationEnabled !== false/);
  assert.match(smoke, /assertNoSecrets/);
});

test("smoke requests have a finite timeout and report failures without hanging", () => {
  const smoke = read("scripts/smoke-verify.mjs");
  assert.match(smoke, /AbortSignal\.timeout\(12_000\)/);
  assert.match(smoke, /request failed or timed out/);
  assert.match(smoke, /function parseJson/);
});
