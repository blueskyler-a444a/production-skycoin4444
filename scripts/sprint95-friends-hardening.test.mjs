import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 95 follow-up wires friends, chat extras, calling, and migration 0053", () => {
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  const sql = read("drizzle/0058_sprint95_friends_chat_calls.sql");
  const friends = journal.entries.find((entry) => entry.tag === "0058_sprint95_friends_chat_calls");
  assert.equal(friends.when, 1798240000000);
  assert.ok(friends.when > Math.max(...journal.entries.filter((entry) => entry.idx < friends.idx).map((entry) => entry.when)));
  assert.ok(journal.entries.at(-1).when > friends.when);
  assert.match(sql, /friend_requests/);
  assert.match(sql, /friendships/);
  assert.match(sql, /friend_invites/);
  assert.match(sql, /friend_presence/);
  assert.match(sql, /msg95_party_members/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(read("server/routers.ts"), /sprint95: sprint95Router/);
  assert.match(read("client/src/App.tsx"), /path="\/friends"/);
  assert.match(read("client/src/pages/Friends.tsx"), /data-testid="friends-page"/);
  assert.match(read("client/src/pages/Friends.tsx"), /data-testid="friend-invite"/);
  assert.match(read("client/src/pages/Messages.tsx"), /data-testid="call-history-tab"/);
  assert.match(read("shared/sprint95.ts"), /TURN_URL/);
  assert.match(read("shared/sprint95.ts"), /SPRINT95_PARTY_MAX = 4/);
  assert.doesNotMatch(read("server/sprint95-friends-store.ts"), /email/);
  assert.doesNotMatch(read("server/private-inbox-store.ts"), /console\.(log|info|debug).*content/);
});
