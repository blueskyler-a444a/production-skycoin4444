import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const router = readFileSync(new URL("../server/commerce-marketplace-upgrades.ts", import.meta.url), "utf8");

test("commerce endpoints explicitly report unavailable until real integrations exist", () => {
  assert.match(router, /status: "unavailable"/);
  assert.match(router, /verified production service/);
  for (const endpoint of ["mintNFT", "createListing", "startAuction", "releaseEscrow", "submitReview", "getSellerRating", "getTokens", "getLiquidityPools", "getPrices", "initiateSwap"]) {
    assert.match(router, new RegExp(endpoint));
  }
});

test("commerce router contains no fabricated financial or marketplace success data", () => {
  assert.doesNotMatch(router, /0x123\.\.\./);
  assert.doesNotMatch(router, /Math\.random/);
  assert.doesNotMatch(router, /rating: 4\.8|reviews: 1000|trustScore: 95/);
  assert.doesNotMatch(router, /success: true|status: "minted"|status: "active"/);
});

test("money-like inputs are constrained to positive values and valid review ratings", () => {
  assert.match(router, /price: z\.number\(\)\.positive\(\)/);
  assert.match(router, /startPrice: z\.number\(\)\.positive\(\)/);
  assert.match(router, /amount: z\.number\(\)\.positive\(\)/);
  assert.match(router, /rating: z\.number\(\)\.int\(\)\.min\(1\)\.max\(5\)/);
});
