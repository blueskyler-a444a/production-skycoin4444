import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { SUPER_SHOP_CATALOG, formatUsd } from "@shared/super-shop-catalog";
import { SKY_SCHOOL_LESSONS, SKY_SCHOOL_TRACKS } from "@shared/sky-school-catalog";
import { IMAGEBOARD_SEED } from "@shared/imageboards";
import { sky444tShopPrice, SKY444T_TOKEN, isFinancialSandboxEnabled } from "@shared/sky444t-treasury";
import { financialCheckoutGate } from "@shared/economy-model";
import { addToCart } from "./ecosystem-pillars-store";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const leftoverHonestPages = [
  "client/src/pages/DatingHome.tsx",
  "client/src/pages/DatingPremium.tsx",
  "client/src/pages/AgeGate.tsx",
  "client/src/pages/NSFWFeed.tsx",
  "client/src/pages/NSFWPlatform.tsx",
  "client/src/pages/DevOps.tsx",
  "client/src/pages/SentimentPipeline.tsx",
  "client/src/pages/AIMarketAgents.tsx",
  "client/src/pages/AgentsDashboard.tsx",
  "client/src/pages/AgentSprint.tsx",
  "client/src/pages/HOPEAIControl.tsx",
];

const polishedRoutes = [
  "client/src/pages/Home.tsx",
  "client/src/pages/Explore.tsx",
  "client/src/pages/Marketplace.tsx",
  "client/src/pages/SkySchool.tsx",
  "client/src/pages/Economy.tsx",
  "client/src/pages/Boards.tsx",
  "client/src/pages/GamingHub.tsx",
  "client/src/pages/GamingForCharity.tsx",
  "client/src/pages/VideoLiveHub.tsx",
  "client/src/pages/Wallet.tsx",
  "client/src/pages/Mining.tsx",
  "client/src/pages/Social.tsx",
  "client/src/pages/Messages.tsx",
  "client/src/pages/SystemStatus.tsx",
  "client/src/pages/Arcade.tsx",
  "client/src/components/PgpAuthFlow.tsx",
];

function read(path: string) {
  return readFileSync(resolve(import.meta.dirname, "..", path), "utf8");
}

function createAuthContext(): TrpcContext {
  return {
    user: {
      id: 68,
      openId: "sprint68-user",
      email: "sprint68@example.com",
      name: "Sprint 68 User",
      loginMethod: "pgp",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: { cookie: "" } } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("Sprint 68 catalog honesty and fail-closed checkout", () => {
  it.each(SUPER_SHOP_CATALOG)("keeps Super Shop SKU $sku as a modeled catalog preview", (product) => {
    expect(product.sku.startsWith("SS-")).toBe(true);
    expect(product.priceCents).toBeGreaterThan(0);
    expect(product.currency).toBe("USD");
    expect(product.vendorFingerprint.length).toBeGreaterThan(8);
    expect(product.trustScore).toBeGreaterThan(0);
    expect(product.escrowRating).toBeGreaterThan(0);
    expect(formatUsd(product.priceCents)).toMatch(/^\$/);
    expect(sky444tShopPrice(product.priceCents)).toBeGreaterThan(0);
    expect(product.description).not.toMatch(/live payout|cash-out now|guaranteed profit/i);
  });

  it.each(SKY_SCHOOL_TRACKS)("keeps Sky School track $id published without invented enrollment totals", (track) => {
    expect(track.title.length).toBeGreaterThan(3);
    expect(track.summary).not.toMatch(/231K|8\.4M|Alex Chen/i);
  });

  it.each(SKY_SCHOOL_LESSONS)("keeps Sky School lesson $id grounded in published text", (lesson) => {
    expect(lesson.title.length).toBeGreaterThan(3);
    expect(lesson.minutes).toBeGreaterThan(0);
    expect(SKY_SCHOOL_TRACKS.some((track) => track.id === lesson.trackId)).toBe(true);
  });

  it.each(IMAGEBOARD_SEED)("keeps imageboard $slug lawful and described", (board) => {
    expect(board.slug.length).toBeGreaterThan(1);
    expect(board.description.length).toBeGreaterThan(8);
    expect(board.title).not.toMatch(/csam|child porn|exploit kit/i);
  });

  it.each(leftoverHonestPages)("keeps leftover simulator %s on HonestPreviewPage", (path) => {
    expect(read(path)).toMatch(/HonestPreviewPage/);
  });

  it.each(polishedRoutes)("keeps polished route %s overflow-safe or cyber-shell wrapped", (path) => {
    const source = read(path);
    expect(source).toMatch(/overflow-x-hidden|cyber-shell|container/);
  });

  it("labels marketplace USD, escrow, and trust figures as catalog preview", () => {
    const shop = read("client/src/pages/Marketplace.tsx");
    expect(shop).toMatch(/modeled/);
    expect(shop).toMatch(/Escrow preview/);
    expect(shop).toMatch(/catalog trust|catalog \{product\.trustScore\}/);
    expect(shop).toMatch(/Cart fail-closed/);
    expect(shop).toMatch(/5% platform fee \+ 2% charity allocation \+ 93% vendor payout/);
    expect(shop).not.toMatch(/LIVE ECONOMY|live payout/i);
  });

  it("disables school and economy checkout while the sandbox flag is off", () => {
    expect(read("client/src/pages/SkySchool.tsx")).toMatch(/disabled=\{!sandbox \|\| !isAuthenticated \|\| checkout\.isPending\}/);
    expect(read("client/src/pages/Economy.tsx")).toMatch(/disabled=\{!sandbox \|\| !isAuthenticated \|\| checkoutSchool\.isPending\}/);
    expect(read("client/src/pages/Economy.tsx")).toMatch(/SANDBOX ECONOMY/);
    expect(read("client/src/pages/Economy.tsx")).not.toMatch(/LIVE ECONOMY/);
  });

  it("replaces live leaderboard and live-room claims with stored records", () => {
    expect(read("client/src/pages/GamingHub.tsx")).toMatch(/Stored leaderboard/);
    expect(read("client/src/pages/GamingHub.tsx")).not.toMatch(/Live leaderboard|live boards/);
    expect(read("client/src/pages/GamingForCharity.tsx")).toMatch(/Stored leaderboard/);
    expect(read("client/src/pages/VideoLiveHub.tsx")).toMatch(/Stored record/);
    expect(read("client/src/pages/VideoLiveHub.tsx")).toMatch(/Live ingest is unpublished/);
    expect(read("client/src/pages/Home.tsx")).not.toMatch(/live experiences/);
    expect(read("client/src/pages/Explore.tsx")).toMatch(/Stored trending posts/);
  });

  it("keeps SKY444T labeled as a $0 Sepolia test token", () => {
    expect(SKY444T_TOKEN.valueUsd).toBe(0);
    expect(SKY444T_TOKEN.totalSupply).toBe(1_000_000);
    expect(SKY444T_TOKEN.chainId).toBe(11155111);
    expect(isFinancialSandboxEnabled("false")).toBe(false);
    expect(financialCheckoutGate("Sky School Pro").ok).toBe(process.env.ENABLE_FINANCIAL_FEATURES === "true");
  });

  it("fail-closes authenticated sandbox cart mutations while financial features are off", async () => {
    const previous = process.env.ENABLE_FINANCIAL_FEATURES;
    process.env.ENABLE_FINANCIAL_FEATURES = "false";
    try {
      const result = await addToCart(68, "SS-FIDO2-OBSIDIAN", 1);
      expect(result.success).toBe(false);
      if (!result.success) expect(result.message).toMatch(/fail-closed/);
      const caller = appRouter.createCaller(createAuthContext());
      const checkout = await caller.economyProfitability.checkoutSchool({ tierId: "pro" });
      expect(checkout.success).toBe(false);
    } finally {
      if (previous === undefined) delete process.env.ENABLE_FINANCIAL_FEATURES;
      else process.env.ENABLE_FINANCIAL_FEATURES = previous;
    }
  });

  it("does not change About founder portraits", () => {
    const about = read("client/src/pages/About.tsx");
    expect(about).toMatch(/FOUNDER_GALLERY/);
    expect(read("client/src/lib/localMedia.ts")).toMatch(/founder-1-glasses\.jpg/);
    expect(read("client/src/lib/localMedia.ts")).toMatch(/founder-5-car\.jpg/);
  });
});
