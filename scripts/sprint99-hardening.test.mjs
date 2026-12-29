import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 99 wires family Easter eggs, constellation, and customizer", () => {
  assert.match(read("client/src/components/EasterEggHost.tsx"), /sky:easter-moon/);
  assert.match(read("client/src/components/EasterEggModal.tsx"), /Save as image/);
  assert.match(read("client/src/components/EasterEggModal.tsx"), /easter-found-badge/);
  assert.match(read("client/src/pages/FamilyConstellation.tsx"), /Family Constellation/);
  assert.match(read("client/src/App.tsx"), /path="\/stars"/);
  assert.match(read("client/src/components/AdminSprint80Panels.tsx"), /colorPrimary/);
  assert.match(read("client/src/components/CommandPalette.tsx"), /paletteLabelForEgg/);
  assert.match(read("client/src/components/Navigation.tsx"), /nav-moon-egg/);
  assert.match(read("client/src/lib/voiceCommandParser.ts"), /for Summer/);
  assert.match(read("shared/sprint80.ts"), /kayleealexis/);
  assert.match(read("shared/route-meta.ts"), /noindex, nofollow/);
  assert.match(read("client/src/pages/About.tsx"), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.doesNotMatch(read("client/src/lib/navRegistry.ts"), /path: "\/stars"/);
});

test("Sprint 99 migration 0049 follows 0038 and stays MySQL-compatible", () => {
  const sql = read("drizzle/0049_sprint99_family_easter_eggs.sql");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  const tags = journal.entries.map((entry) => entry.tag);
  const sprint99 = journal.entries.find((entry) => entry.tag === "0049_sprint99_family_easter_eggs");
  const sprint86 = journal.entries.find((entry) => entry.tag === "0038_sprint86_comeback_seasons_digest");
  assert.equal(tags.includes("0049_sprint99_family_easter_eggs"), true);
  assert.ok(tags.indexOf("0038_sprint86_comeback_seasons_digest") < tags.indexOf("0049_sprint99_family_easter_eggs"));
  assert.equal(sprint99.when, 1798178400000);
  assert.ok(sprint99.when > sprint86.when);
  assert.match(sql, /color_primary/);
  assert.match(sql, /'summer'/);
  assert.match(sql, /'alexis'/);
  assert.match(sql, /'luna'/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
  assert.equal(existsSync(new URL("../client/src/pages/FamilyConstellation.tsx", import.meta.url)), true);
});
