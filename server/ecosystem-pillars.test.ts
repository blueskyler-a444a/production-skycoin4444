import { describe, expect, it } from "vitest";
import { SUPER_SHOP_CATALOG, filterSuperShopCatalog, isLawfulCatalogItem } from "../shared/super-shop-catalog";
import { pointsFromGameScore, validateVideoSubmission, languageTutorFallback } from "../shared/ecosystem-impact";
import {
  SKY444T_TOKEN,
  remainingTreasury,
  settleCharityWager,
  sky444tShopPrice,
  splitCharityWager,
} from "../shared/sky444t-treasury";

describe("Super Shop catalog", () => {
  it("seeds 12-18 lawful products across categories", () => {
    expect(SUPER_SHOP_CATALOG.length).toBeGreaterThanOrEqual(12);
    expect(SUPER_SHOP_CATALOG.length).toBeLessThanOrEqual(18);
    expect(SUPER_SHOP_CATALOG.every(isLawfulCatalogItem)).toBe(true);
    expect(new Set(SUPER_SHOP_CATALOG.map((item) => item.sku)).size).toBe(SUPER_SHOP_CATALOG.length);
  });

  it("filters by query, category, and charity sort", () => {
    const hardware = filterSuperShopCatalog(SUPER_SHOP_CATALOG, { category: "security-hardware" });
    expect(hardware.every((item) => item.category === "security-hardware")).toBe(true);
    const search = filterSuperShopCatalog(SUPER_SHOP_CATALOG, { query: "faraday" });
    expect(search.length).toBeGreaterThan(0);
    const charity = filterSuperShopCatalog(SUPER_SHOP_CATALOG, { sort: "charity" });
    expect(charity[0].charityAllocationBps).toBeGreaterThanOrEqual(charity[charity.length - 1].charityAllocationBps);
  });
});

describe("Ecosystem pillars helpers", () => {
  it("validates video submissions and rejects unsafe URLs", () => {
    expect(validateVideoSubmission({ title: "Lab notes", videoUrl: "https://cdn.example.com/clip.mp4" }).ok).toBe(true);
    expect(validateVideoSubmission({ title: "Lab notes", videoUrl: "http://cdn.example.com/clip.mp4" }).ok).toBe(false);
    expect(validateVideoSubmission({ title: "x", videoUrl: "https://cdn.example.com/clip.mp4" }).ok).toBe(false);
  });

  it("awards extra impact points at game milestones", () => {
    expect(pointsFromGameScore("crypto-quiz", 8)).toBeGreaterThan(pointsFromGameScore("crypto-quiz", 3));
  });

  it("returns an offline HOPE AI tutor fallback", () => {
    expect(languageTutorFallback("en-es", "hola")).toMatch(/HOPE AI tutor is offline/);
  });
});

describe("SKY444T treasury and charity wager math", () => {
  it("labels the token as a $0-value Sepolia test asset with 1,000,000 supply", () => {
    expect(SKY444T_TOKEN.totalSupply).toBe(1_000_000);
    expect(SKY444T_TOKEN.chainId).toBe(11155111);
    expect(SKY444T_TOKEN.contractAddress).toBe("0x2a6a0CdB97256a2822Fb83071Dd8615823c37885");
    expect(SKY444T_TOKEN.treasuryWallet).toBe("0x1cBC44D82d410CFbD6238CA2767345DD21316211");
    expect(SKY444T_TOKEN.valueUsd).toBe(0);
    expect(SKY444T_TOKEN.disclaimer).toMatch(/\$0-value/);
  });

  it("tracks remaining treasury without going negative", () => {
    expect(remainingTreasury(250)).toBe(999_750);
    expect(remainingTreasury(2_000_000)).toBe(0);
  });

  it("splits charity wagers into house edge, boost, and playable stake", () => {
    const split = splitCharityWager(100, 500);
    expect(split.houseEdge).toBe(2);
    expect(split.charityBoost).toBe(5);
    expect(split.charityTake).toBe(7);
    expect(split.playableStake).toBe(93);
  });

  it("routes losing playable stake into charity impact", () => {
    const split = splitCharityWager(50, 0);
    const loss = settleCharityWager({ split, won: false, payoutMultiplier: 1.9 });
    expect(loss.payout).toBe(0);
    expect(loss.charityPoints).toBe(split.wager);
    expect(loss.unclaimedPool).toBe(split.playableStake);
    const win = settleCharityWager({ split, won: true, payoutMultiplier: 1.9 });
    expect(win.payout).toBe(Math.floor(split.playableStake * 1.9));
    expect(win.charityPoints).toBe(split.charityTake);
  });

  it("prices shop items in whole SKY444T units", () => {
    expect(sky444tShopPrice(4900)).toBe(111);
    expect(sky444tShopPrice(4400)).toBe(100);
  });
});
