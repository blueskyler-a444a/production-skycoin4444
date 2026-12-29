import {
  isAnySky444tFeatureEnabled,
  isFinancialMasterOverride,
  setRuntimeTokenFeaturesPaused,
} from "./token-features";

export const SKY444T_TOKEN = {
  symbol: "SKY444T",
  name: "SKY444T Sepolia Test Token",
  decimals: 0,
  totalSupply: 1_000_000,
  chainId: 11155111,
  network: "Ethereum Sepolia",
  contractAddress: "0x2a6a0CdB97256a2822Fb83071Dd8615823c37885",
  treasuryWallet: "0x1cBC44D82d410CFbD6238CA2767345DD21316211",
  etherscanContract: "https://sepolia.etherscan.io/address/0x2a6a0CdB97256a2822Fb83071Dd8615823c37885",
  etherscanTreasury: "https://sepolia.etherscan.io/address/0x1cBC44D82d410CFbD6238CA2767345DD21316211",
  valueUsd: 0,
  utilityCreditUsd: 0.44,
  utilityCreditCents: 44,
  label: "$0-value Ethereum Sepolia testnet token",
  disclaimer:
    "SKY444T is a $0-value Ethereum Sepolia testnet token for sandbox rewards only. It is not cash, cannot be cashed out, and is not used for real-money wagering. Inside Skycoin4444 it is an in-app utility credit valued at $0.44 per credit for platform spends. It is not an investment contract, IPO, or public ICO.",
} as const;

export const SKY444T_SUPPLY_SPLIT = {
  totalSupply: 1_000_000,
  communityRewardsPool: 250_000,
  tokenStorePool: 750_000,
} as const;

export const SKY444T_UTILITY_CREDIT_USD = 0.44;
export const SKY444T_UTILITY_CREDIT_CENTS = 44;

export const SKY444T_REWARDS = {
  socialPost: 5,
  socialEngage: 1,
  videoUpload: 15,
  liveParticipate: 3,
  languagePractice: 4,
  gamingMilestone: 8,
  gamingDailyChallenge: 5,
  gamingStreak: 4,
  studyLesson: 2,
  studyQuizMastery: 6,
  studyTrackComplete: 12,
  studyAcademyComplete: 25,
  sandboxStarterGrant: 50,
} as const;

export type Sky444tRewardReason = keyof typeof SKY444T_REWARDS;

export const CHARITY_WAGER_GAMES = ["dice", "wheel", "coinflip", "raffle", "highlow"] as const;
export type CharityWagerGame = (typeof CHARITY_WAGER_GAMES)[number];

export const CHARITY_WAGER_HOUSE_EDGE_BPS = 200; // 2%
export const CHARITY_WAGER_MAX_BOOST_BPS = 1000; // 10%

export type CharityWagerSplit = {
  wager: number;
  houseEdge: number;
  charityBoost: number;
  charityTake: number;
  playableStake: number;
};

export function splitCharityWager(wager: number, charityBoostBps = 0): CharityWagerSplit {
  if (!Number.isInteger(wager) || wager < 1) {
    throw new Error("Wager must be a positive whole SKY444T amount.");
  }
  if (!Number.isInteger(charityBoostBps) || charityBoostBps < 0 || charityBoostBps > CHARITY_WAGER_MAX_BOOST_BPS) {
    throw new Error("Charity boost must be between 0 and 1000 bps.");
  }
  const houseEdge = Math.max(1, Math.floor((wager * CHARITY_WAGER_HOUSE_EDGE_BPS) / 10_000) || (wager >= 1 ? 1 : 0));
  const charityBoost = Math.floor((wager * charityBoostBps) / 10_000);
  const charityTake = Math.min(wager, houseEdge + charityBoost);
  const playableStake = wager - charityTake;
  return { wager, houseEdge, charityBoost, charityTake, playableStake };
}

export function settleCharityWager(input: {
  split: CharityWagerSplit;
  won: boolean;
  payoutMultiplier: number;
}): {
  playerDelta: number;
  charityPoints: number;
  unclaimedPool: number;
  payout: number;
} {
  const { split, won, payoutMultiplier } = input;
  if (won) {
    const payout = Math.floor(split.playableStake * payoutMultiplier);
    return {
      playerDelta: payout - split.wager,
      charityPoints: split.charityTake,
      unclaimedPool: 0,
      payout,
    };
  }
  return {
    playerDelta: -split.wager,
    charityPoints: split.charityTake + split.playableStake,
    unclaimedPool: split.playableStake,
    payout: 0,
  };
}

export function sky444tShopPrice(priceCents: number): number {
  return Math.max(1, Math.round(priceCents / SKY444T_UTILITY_CREDIT_CENTS));
}

export function usdCentsForSky444t(amount: number): number {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new Error("SKY444T amount must be a non-negative whole number.");
  }
  return amount * SKY444T_UTILITY_CREDIT_CENTS;
}

export function sky444tForUsdCents(priceCents: number): number {
  return sky444tShopPrice(priceCents);
}

export function formatSky444tUtilityUsd(amount: number): string {
  return `$${(usdCentsForSky444t(amount) / 100).toFixed(2)}`;
}

export function remainingTreasury(distributed: number, total: number = SKY444T_TOKEN.totalSupply): number {
  return Math.max(0, total - Math.max(0, distributed));
}

export function remainingCommunityRewards(distributedFromRewards: number): number {
  return remainingTreasury(distributedFromRewards, SKY444T_SUPPLY_SPLIT.communityRewardsPool);
}

export function remainingTokenStorePool(soldFromStore: number): number {
  return remainingTreasury(soldFromStore, SKY444T_SUPPLY_SPLIT.tokenStorePool);
}

export function tokenStorePriceCents(quantity: number): number {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error("Token-store quantity must be a positive whole SKY444T amount.");
  }
  return usdCentsForSky444t(quantity);
}

let runtimeFinancialFeaturesPaused = false;

export function setRuntimeFinancialFeaturesPaused(paused: boolean) {
  runtimeFinancialFeaturesPaused = Boolean(paused);
  setRuntimeTokenFeaturesPaused(paused);
}

export function isFinancialSandboxEnabled(flag = process.env.ENABLE_FINANCIAL_FEATURES): boolean {
  if (runtimeFinancialFeaturesPaused) return false;
  if (flag === "true") return true;
  return isAnySky444tFeatureEnabled(process.env, false) || isFinancialMasterOverride();
}
