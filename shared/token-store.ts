import { SKY444T_SUPPLY_SPLIT, SKY444T_TOKEN, SKY444T_UTILITY_CREDIT_CENTS, SKY444T_UTILITY_CREDIT_USD, tokenStorePriceCents } from "./sky444t-treasury";
import { DROPSHIP_RECEIVING_WALLET } from "./dropship-catalog";
import { sky444tShopPrice } from "./sky444t-treasury";

export const TOKEN_STORE_DISCLOSURE =
  "This portal sells in-app SKY444T utility credits from the 750,000 treasury utility-credit store. Each credit is valued at $0.44 inside Skycoin4444. It is NOT a registered IPO, public ICO, investment contract, or security. SKY444T remains a $0-value Ethereum Sepolia testnet / platform utility credit with no cash-out, dividend, or ownership rights.";

export const TOKEN_STORE_BUNDLES = [
  { id: "pack-25", label: "25 credits", sky444t: 25, priceCents: tokenStorePriceCents(25), blurb: "25 SKY444T · $11.00 utility value." },
  { id: "pack-100", label: "100 credits", sky444t: 100, priceCents: tokenStorePriceCents(100), blurb: "100 SKY444T · $44.00 utility value." },
  { id: "pack-500", label: "500 credits", sky444t: 500, priceCents: tokenStorePriceCents(500), blurb: "500 SKY444T · $220.00 utility value." },
  { id: "pack-1000", label: "1,000 credits", sky444t: 1_000, priceCents: tokenStorePriceCents(1_000), blurb: "1,000 SKY444T · $440.00 utility value." },
] as const;

export type TokenStoreBundleId = (typeof TOKEN_STORE_BUNDLES)[number]["id"];

export const AI_CREDIT_PACKS = [
  { id: "ai-spark", label: "AI Spark", sky444tCost: 1, microUsd: 440_000, blurb: "1 SKY444T ($0.44) converted into HOPE AI metered credits." },
  { id: "ai-focus", label: "AI Focus", sky444tCost: 5, microUsd: 2_200_000, blurb: "5 SKY444T ($2.20) converted into HOPE AI metered credits." },
] as const;

export const UTILITY_SPEND_TABLE = [
  { sink: "Charity Wager", route: "/gaming-for-charity", example: "1 SKY444T wager uses $0.44 utility value; platform sustainability fee + charity pool split apply." },
  { sink: "Super Shop / dropship", route: "/marketplace", example: `A $44.00 retail item costs ${sky444tShopPrice(4400)} SKY444T at $0.44 per credit.` },
  { sink: "HOPE AI", route: "/hope-ai", example: "Metered prompts bill Groq cost plus 25%, payable in AI credits or SKY444T at $0.44." },
  { sink: "Sky School Pro", route: "/sky-school", example: `Sky School Pro ($12.00) unlocks for ${sky444tShopPrice(1200)} SKY444T.` },
  { sink: "Boards & Social", route: "/boards", example: "Thread boosts and profile badges spend SKY444T utility credits." },
] as const;

export function getTokenStoreBundle(id: string) {
  return TOKEN_STORE_BUNDLES.find((bundle) => bundle.id === id) ?? null;
}

export function getAiCreditPack(id: string) {
  return AI_CREDIT_PACKS.find((pack) => pack.id === id) ?? null;
}

export function quoteCustomTokenStorePurchase(quantity: number) {
  const priceCents = tokenStorePriceCents(quantity);
  return {
    quantity,
    priceCents,
    priceUsd: priceCents / 100,
    unitUsd: SKY444T_UTILITY_CREDIT_USD,
    unitCents: SKY444T_UTILITY_CREDIT_CENTS,
  };
}

export const TOKEN_STORE_META = {
  token: SKY444T_TOKEN,
  split: SKY444T_SUPPLY_SPLIT,
  receivingWallet: DROPSHIP_RECEIVING_WALLET,
  disclosure: TOKEN_STORE_DISCLOSURE,
  unitUsd: SKY444T_UTILITY_CREDIT_USD,
  notIpo: true,
  notIco: true,
  notSecurity: true,
} as const;
