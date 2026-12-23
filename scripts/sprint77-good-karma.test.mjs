import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 77 registers Good Karma, Mistake Jar, Round-Up, deeds, and cause voting", () => {
  const charity = read("client/src/pages/Charity.tsx");
  const dashboard = read("client/src/pages/Dashboard.tsx");
  const profile = read("client/src/pages/Profile.tsx");
  const home = read("client/src/pages/Home.tsx");
  const gaming = read("client/src/pages/GamingHub.tsx");
  const boards = read("client/src/pages/Boards.tsx");
  const hud = read("client/src/components/EngagementHud.tsx");
  const shop = read("client/src/pages/Marketplace.tsx");
  const dating = read("client/src/pages/DatingHome.tsx");
  const router = read("server/sprint77-router.ts");
  const sql = read("drizzle/0029_sprint77_good_karma_mistake_jar.sql");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  assert.match(charity, /CharityKarmaHub/);
  assert.match(dashboard, /KarmaBadge/);
  assert.match(profile, /KarmaBadge/);
  assert.match(home, /MistakeJarQuickButton/);
  assert.match(gaming, /MistakeJarQuickButton/);
  assert.match(boards, /MistakeJarQuickButton/);
  assert.match(hud, /RoundUpToggle/);
  assert.match(shop, /RoundUpToggle/);
  assert.match(dating, /RoundUpToggle/);
  assert.match(router, /setRoundUpPreference/);
  assert.match(router, /getKarmaProfile/);
  assert.match(router, /dropMistakeJar/);
  assert.match(router, /castCauseVote/);
  assert.match(sql, /mistake_jar_drops/);
  assert.equal(journal.entries.some((entry) => entry.tag === "0029_sprint77_good_karma_mistake_jar"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0030_sprint81_arcade_messaging2_skyschool_viral"), true);
  assert.equal(existsSync(new URL("../client/src/components/MistakeJarPanel.tsx", import.meta.url)), true);
});

test("Sprint 77 keeps About portraits, OAuth 410, fail-closed env defaults, and honest SKY444T copy", () => {
  assert.match(read("client/src/pages/About.tsx"), /LOCAL_MEDIA\.founderPortrait/);
  assert.match(read("client/src/pages/About.tsx"), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.match(read("server/_core/oauth.ts"), /status\(410\)/);
  assert.match(read(".env.example"), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read(".env.example"), /PGP_REGISTRATION_ENABLED=false/);
  assert.match(read("shared/good-karma.ts"), /SKY444T_TOKEN\.disclaimer/);
  assert.match(read("shared/sky444t-treasury.ts"), /\$0-value Ethereum Sepolia testnet token/);
  assert.match(read("shared/sky444t-treasury.ts"), /\$0\.44/);
  assert.match(read("server/routers.ts"), /Charity donation processing is not connected yet/);
});
