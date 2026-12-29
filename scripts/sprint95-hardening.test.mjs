import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 95 wires realtime messaging, calling, safety, and migration 0045", () => {
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  const sql = read("drizzle/0045_sprint95_messaging_calling.sql");
  assert.equal(journal.entries.some((entry) => entry.tag === "0045_sprint95_messaging_calling"), true);
  assert.equal(journal.entries.find((entry) => entry.tag === "0045_sprint95_messaging_calling").when, 1798203600000);
  assert.ok(journal.entries.findIndex((entry) => entry.tag === "0044_sprint94_super_shop_checkout") < journal.entries.findIndex((entry) => entry.tag === "0045_sprint95_messaging_calling"));
  assert.equal(journal.entries.find((entry) => entry.tag === "0045_sprint95_messaging_calling")?.tag, "0045_sprint95_messaging_calling");
  assert.equal(journal.entries.find((entry) => entry.tag === "0045_sprint95_messaging_calling")?.when, 1798203600000);
  assert.ok(journal.entries.at(-1).when > Math.max(...journal.entries.slice(0, -1).map((entry) => entry.when)));
  assert.match(sql, /msg95_thread_prefs/);
  assert.match(sql, /msg95_reports/);
  assert.match(sql, /reply_to_id/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(read("server/routers.ts"), /sprint95: sprint95Router/);
  assert.match(read("server/_core/index.ts"), /attachMessagingRealtime/);
  assert.match(read("server/sprint95-realtime.ts"), /\/ws\/messaging/);
  assert.match(read("client/src/pages/Messages.tsx"), /data-testid="message-search"/);
  assert.match(read("client/src/pages/Messages.tsx"), /data-testid="incoming-call-banner"/);
  assert.match(read("client/src/components/MessagesUnreadBadge.tsx"), /messages-unread-badge/);
  assert.match(read("shared/sprint95.ts"), /stun:stun.l.google.com:19302/);
  assert.doesNotMatch(read("server/private-inbox-store.ts"), /console\.(log|info|debug).*content/);
  assert.match(read("client/src/pages/Messages.tsx"), /Missed|missed_call/);
});
