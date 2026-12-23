import test from "node:test";
import assert from "node:assert/strict";
import { liveServerAvailable } from "./live-server.mjs";

const base = process.env.SPRINT70_BASE_URL || process.env.SMOKE_BASE_URL || "http://127.0.0.1:3000";
const live = await liveServerAvailable(base);

async function request(path) {
  const response = await fetch(`${base}${path}`, { redirect: "manual" });
  const text = await response.text();
  return { response, text };
}

test("Sprint 70 live health and OAuth stay fail-closed", { skip: !live }, async () => {
  const health = await request("/api/health");
  assert.equal(health.response.status, 200);
  const body = JSON.parse(health.text);
  assert.equal(body.financialFeaturesEnabled, false);
  assert.equal(body.pgpRegistrationEnabled, false);
  const login = await request("/api/oauth/login");
  assert.equal(login.response.status, 410);
});

test("Sprint 70 audited shells stay reachable", { skip: !live }, async () => {
  for (const path of ["/", "/login", "/signup", "/marketplace", "/token-store", "/gaming-for-charity", "/hope-ai", "/sky-school", "/boards", "/social", "/charity", "/economy", "/canary", "/dead-drop", "/modlog", "/admin", "/dashboard"]) {
    const page = await request(path);
    assert.equal(page.response.status, 200, path);
    assert.match(page.text, /SKYCOIN4444/);
  }
});
