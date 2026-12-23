import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("release gate includes Sprint 70 hardening, HTTP, and gate tests", () => {
  const pkg = read("package.json");
  assert.match(pkg, /scripts\/sprint70-hardening\.test\.mjs/);
  assert.match(pkg, /scripts\/sprint70-http\.test\.mjs/);
  assert.match(pkg, /scripts\/sprint70-release-gate\.test\.mjs/);
});

test("release gate keeps Sprint 69 chrome coverage", () => {
  assert.match(read("package.json"), /scripts\/sprint69-hardening\.test\.mjs/);
  assert.match(read("client/src/pages/Home.tsx"), /cyber-shell/);
});
