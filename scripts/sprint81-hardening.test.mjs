import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 81 wires messaging 2.0, charity arcade, academy, and viral cards", () => {
  assert.match(read("client/src/pages/Messages.tsx"), /Challenge to 4444 Coinflip/);
  assert.match(read("client/src/pages/Messages.tsx"), /Screen share/);
  assert.match(read("client/src/pages/Messages.tsx"), /VoiceNotePlayer/);
  assert.match(read("client/src/components/CharityArcade.tsx"), /SkyCrash/);
  assert.match(read("client/src/components/CharityArcade.tsx"), /Drop ball/);
  assert.match(read("client/src/components/ViralShareCard.tsx"), /Copy Share Image/);
  assert.match(read("client/src/pages/SkySchoolAcademy.tsx"), /Learn-to-earn/);
  assert.match(read("client/src/pages/SkySchoolAcademy.tsx"), /CONTINUE LEARNING/);
  assert.match(read("client/src/pages/SkySchoolAcademyLesson.tsx"), /Lesson complete|Try this lesson again/);
  assert.match(read("client/src/pages/SchoolDashboard.tsx"), /Learning dashboard/);
  assert.match(read("server/sprint81-school-store.ts"), /nextLessonId/);
  assert.match(read("client/src/App.tsx"), /path="\/academy"/);
  assert.match(read("server/routers.ts"), /charityArcade: charityArcadeRouter/);
  assert.match(read("client/src/pages/About.tsx"), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.match(read("shared/sky444t-treasury.ts"), /\$0-value Ethereum Sepolia testnet token/);
});

test("Sprint 81 migration 0028 follows 0027", () => {
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  const tags = journal.entries.map((entry) => entry.tag);
  assert.equal(tags.includes("0030_sprint81_arcade_messaging2_skyschool_viral"), true);
  assert.ok(tags.indexOf("0029_sprint77_good_karma_mistake_jar") < tags.indexOf("0030_sprint81_arcade_messaging2_skyschool_viral"));
});
