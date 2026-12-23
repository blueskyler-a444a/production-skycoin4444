import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("growth sprint wires referrals, activity inbox, zaps, and charity milestones", () => {
  const app = read("client/src/App.tsx");
  const nav = read("client/src/components/Navigation.tsx");
  const referrals = read("client/src/pages/Referrals.tsx");
  const activity = read("client/src/pages/Activity.tsx");
  const charity = read("client/src/pages/Charity.tsx");
  const boards = read("client/src/pages/Boards.tsx");
  const social = read("client/src/pages/Social.tsx");
  const reels = read("client/src/pages/Reels.tsx");
  const tutors = read("client/src/pages/LanguageExchange.tsx");
  const about = read("client/src/pages/About.tsx");
  assert.match(app, /path="\/activity"/);
  assert.match(app, /GlobalPulse/);
  assert.match(nav, /NotificationBell/);
  assert.match(referrals, /\/signup\?ref=/);
  assert.match(referrals, /Copy link/);
  assert.match(referrals, /community rewards pool/);
  assert.match(referrals, /Self-referrals are blocked/);
  assert.doesNotMatch(referrals, /Referral rewards are disabled|No bonus is issued/);
  assert.match(social, /TipButton/);
  assert.match(social, /surface="social-post"/);
  assert.doesNotMatch(social, /Tips off/);
  assert.match(activity, /Mark all read/);
  assert.match(activity, /Stripe test checkout/);
  assert.match(charity, /Top Charity Champions/);
  assert.match(charity, /Community charity milestones/);
  assert.match(boards, /TipButton/);
  assert.match(boards, /surface="board-thread"/);
  assert.match(reels, /ZapButton/);
  assert.match(tutors, /ZapButton/);
  assert.match(about, /LOCAL_MEDIA\.founderPortrait/);
  assert.match(about, /Skyler Blue smiling in glasses/);
});

test("0023 migration and SKY444T disclosures stay honest", () => {
  const sql = read("drizzle/0023_referrals_notifications_zaps.sql");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  const growth = read("shared/growth.ts");
  const oauth = read("server/_core/oauth.ts");
  const tags = journal.entries.map((entry) => entry.tag);
  assert.equal(tags.includes("0023_referrals_notifications_zaps"), true);
  assert.equal(tags.includes("0024_universal_tips_dating_calling"), true);
  assert.equal(tags.includes("0025_skypulse_autopost_engine"), true);
  assert.equal(tags.includes("0026_litty_smokers_lounge_board"), true);
  assert.ok(tags.indexOf("0023_referrals_notifications_zaps") < tags.indexOf("0024_universal_tips_dating_calling"));
  assert.ok(tags.indexOf("0024_universal_tips_dating_calling") < tags.indexOf("0025_skypulse_autopost_engine"));
  assert.ok(tags.indexOf("0025_skypulse_autopost_engine") < tags.indexOf("0026_litty_smokers_lounge_board"));
  assert.match(sql, /250000/);
  assert.match(growth, /\$0\.44/);
  assert.match(growth, /not an investment or security/);
  assert.match(oauth, /410/);
});
