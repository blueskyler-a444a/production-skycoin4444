import test from "node:test";
import assert from "node:assert/strict";
import { liveServerAvailable } from "./live-server.mjs";

const base = process.env.SPRINT73_BASE_URL || process.env.SMOKE_BASE_URL || "http://127.0.0.1:3000";
const live = await liveServerAvailable(base);

async function request(path) {
  const response = await fetch(`${base}${path}`, { redirect: "manual" });
  const text = await response.text();
  return { response, text };
}

test("Sprint 73 litty lounge and boards stay reachable", { skip: !live }, async () => {
  for (const path of ["/boards", "/boards/litty", "/modlog"]) {
    const page = await request(path);
    assert.equal(page.response.status, 200, path);
    assert.match(page.text, /SKYCOIN4444/);
  }
});
