/**
 * Granular SKY444T token-feature flags.
 *
 * Each flag defaults to the safe (off) value and is switchable by env.
 * ENABLE_FINANCIAL_FEATURES remains a master override for backwards
 * compatibility, except fiat sales and payouts which stay forced off.
 */

export const SKY444T_NO_CASH_VALUE_LABEL =
  "SKY444T is a testnet utility credit with no cash value.";

export const TOKEN_FEATURE_FLAG_NAMES = [
  "ENABLE_TOKEN_REWARDS",
  "ENABLE_TOKEN_TIPS",
  "ENABLE_TOKEN_TRANSFERS",
  "ENABLE_TOKEN_STAKING",
  "ENABLE_TOKEN_SWAPS",
  "ENABLE_WALLET",
  "ENABLE_TOKEN_WAGERS",
  "ENABLE_TOKEN_FIAT_SALES",
  "ENABLE_PAYOUTS",
] as const;

export type TokenFeatureFlagName = (typeof TOKEN_FEATURE_FLAG_NAMES)[number];

export type TokenFeatureEnv = Record<string, string | undefined>;

export type TokenFeatureSnapshot = {
  masterOverride: boolean;
  rewards: boolean;
  tips: boolean;
  transfers: boolean;
  staking: boolean;
  swaps: boolean;
  wallet: boolean;
  wagers: boolean;
  fiatSales: boolean;
  payouts: boolean;
  sandboxLive: boolean;
  label: string;
};

let runtimePaused = false;

export function setRuntimeTokenFeaturesPaused(paused: boolean) {
  runtimePaused = Boolean(paused);
}

export function isRuntimeTokenFeaturesPaused() {
  return runtimePaused;
}

function envTrue(env: TokenFeatureEnv, name: string): boolean {
  return env[name] === "true";
}

export function isFinancialMasterOverride(env: TokenFeatureEnv = process.env): boolean {
  return envTrue(env, "ENABLE_FINANCIAL_FEATURES");
}

function tokenFlagEnabled(name: TokenFeatureFlagName, env: TokenFeatureEnv, paused: boolean): boolean {
  if (paused) return false;
  if (name === "ENABLE_TOKEN_FIAT_SALES" || name === "ENABLE_PAYOUTS") {
    // Forced off: no selling SKY444T for real money, no ICO, no fiat/crypto payouts.
    return false;
  }
  return envTrue(env, name) || isFinancialMasterOverride(env);
}

export function isTokenRewardsEnabled(env: TokenFeatureEnv = process.env, paused = runtimePaused): boolean {
  return tokenFlagEnabled("ENABLE_TOKEN_REWARDS", env, paused);
}

export function isTokenTipsEnabled(env: TokenFeatureEnv = process.env, paused = runtimePaused): boolean {
  return tokenFlagEnabled("ENABLE_TOKEN_TIPS", env, paused);
}

export function isTokenTransfersEnabled(env: TokenFeatureEnv = process.env, paused = runtimePaused): boolean {
  return tokenFlagEnabled("ENABLE_TOKEN_TRANSFERS", env, paused);
}

export function isTokenStakingEnabled(env: TokenFeatureEnv = process.env, paused = runtimePaused): boolean {
  return tokenFlagEnabled("ENABLE_TOKEN_STAKING", env, paused);
}

export function isTokenSwapsEnabled(env: TokenFeatureEnv = process.env, paused = runtimePaused): boolean {
  return tokenFlagEnabled("ENABLE_TOKEN_SWAPS", env, paused);
}

export function isWalletEnabled(env: TokenFeatureEnv = process.env, paused = runtimePaused): boolean {
  return tokenFlagEnabled("ENABLE_WALLET", env, paused);
}

export function isTokenWagersEnabled(env: TokenFeatureEnv = process.env, paused = runtimePaused): boolean {
  return tokenFlagEnabled("ENABLE_TOKEN_WAGERS", env, paused);
}

export function isTokenFiatSalesEnabled(_env: TokenFeatureEnv = process.env): boolean {
  return false;
}

export function isPayoutsEnabled(_env: TokenFeatureEnv = process.env): boolean {
  return false;
}

export function isAnySky444tFeatureEnabled(env: TokenFeatureEnv = process.env, paused = runtimePaused): boolean {
  return (
    isTokenRewardsEnabled(env, paused) ||
    isTokenTipsEnabled(env, paused) ||
    isTokenTransfersEnabled(env, paused) ||
    isTokenStakingEnabled(env, paused) ||
    isTokenSwapsEnabled(env, paused) ||
    isWalletEnabled(env, paused) ||
    isTokenWagersEnabled(env, paused)
  );
}

export function getTokenFeatureSnapshot(
  env: TokenFeatureEnv = process.env,
  paused = runtimePaused,
): TokenFeatureSnapshot {
  return {
    masterOverride: isFinancialMasterOverride(env),
    rewards: isTokenRewardsEnabled(env, paused),
    tips: isTokenTipsEnabled(env, paused),
    transfers: isTokenTransfersEnabled(env, paused),
    staking: isTokenStakingEnabled(env, paused),
    swaps: isTokenSwapsEnabled(env, paused),
    wallet: isWalletEnabled(env, paused),
    wagers: isTokenWagersEnabled(env, paused),
    fiatSales: false,
    payouts: false,
    sandboxLive: isAnySky444tFeatureEnabled(env, paused),
    label: SKY444T_NO_CASH_VALUE_LABEL,
  };
}

export const TOKEN_DAILY_LIMITS = {
  rewards: 250,
  tips: 500,
  transfers: 1_000,
  staking: 2_000,
  swaps: 1_000,
  wagers: 500,
  actions: 80,
} as const;

export const TOKEN_RATE_LIMITS = {
  windowMs: 60_000,
  maxActions: 20,
} as const;

export const TOKEN_STAKING_POOLS = [
  { id: "flex-7", lockDays: 7, aprBps: 400, label: "Flex 7-day" },
  { id: "growth-30", lockDays: 30, aprBps: 800, label: "Growth 30-day" },
  { id: "vault-90", lockDays: 90, aprBps: 1200, label: "Vault 90-day" },
] as const;

export const TOKEN_STAKING_APR_LABEL = "testnet rewards, no cash value";

export const TOKEN_SWAP_PAIRS = [
  { from: "SKY444T", to: "tCREDIT", rate: 1, note: "Sepolia testnet ledger pair" },
  { from: "tCREDIT", to: "SKY444T", rate: 1, note: "Sepolia testnet ledger pair" },
] as const;

export const EXTERNAL_MARKET_ASSETS = ["TRUMP", "DOGE", "BTC", "ETH", "USDT"] as const;
