import { SKY444T_TOKEN } from "./sky444t-treasury";
import { DOGE_MAINNET, SKY444T_SEPOLIA, TRUMP_SOLANA } from "./wallets";

export const COMMUNITY_VOTE_CATEGORIES = ["features", "charity", "games", "events"] as const;
export type CommunityVoteCategory = (typeof COMMUNITY_VOTE_CATEGORIES)[number];

export const COMMUNITY_VOTE_DISCLAIMER =
  "Non-binding community voting. Results are a community signal only. They are not a shareholder vote, not a financial product, and not a promise of any outcome. Token balances are used only as a quadratic-style participation weight. SKY444T remains a $0-value Sepolia test token. DOGE and TRUMP balances are independent external assets and are not sold, swapped, or paid out here.";

export const COMMUNITY_VOTE_MIN_OPTIONS = 2;
export const COMMUNITY_VOTE_MAX_OPTIONS = 6;
export const COMMUNITY_VOTE_MIN_ACCOUNT_AGE_MS = 24 * 60 * 60 * 1000;
export const DEFAULT_VOTER_CAP_SHARE = 0.1;
export const DEFAULT_PROPOSAL_REPUTATION = 25;

export type TokenWeightTable = {
  SKY444T: number;
  DOGE: number;
  TRUMP: number;
};

export const DEFAULT_TOKEN_WEIGHT_TABLE: TokenWeightTable = {
  SKY444T: 1,
  DOGE: 1,
  TRUMP: 1,
};

export type VoteTokenBalances = {
  SKY444T: number;
  DOGE: number;
  TRUMP: number;
};

export type VotingPowerBreakdown = {
  eligible: boolean;
  reason: string | null;
  base: number;
  tokenUnits: VoteTokenBalances;
  tokenUnitWeight: number;
  tokenWeight: number;
  reputation: number;
  xp: number;
  reputationScore: number;
  reputationWeight: number;
  uncapped: number;
  capped: number;
  capShare: number;
  snapshotLocked: boolean;
};

export function sqrtWeight(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.sqrt(value);
}

export function tokenUnitWeight(balances: VoteTokenBalances, table: TokenWeightTable): number {
  return (
    Math.max(0, balances.SKY444T) * Math.max(0, table.SKY444T) +
    Math.max(0, balances.DOGE) * Math.max(0, table.DOGE) +
    Math.max(0, balances.TRUMP) * Math.max(0, table.TRUMP)
  );
}

export function reputationScore(reputation: number, xp: number): number {
  return Math.max(0, reputation) + Math.max(0, xp);
}

export function uncappedVotingPower(input: {
  eligible: boolean;
  balances: VoteTokenBalances;
  table: TokenWeightTable;
  reputation: number;
  xp: number;
}): Omit<VotingPowerBreakdown, "capped" | "capShare" | "snapshotLocked" | "reason"> {
  const base = input.eligible ? 1 : 0;
  const unit = tokenUnitWeight(input.balances, input.table);
  const tokenWeight = sqrtWeight(unit);
  const score = reputationScore(input.reputation, input.xp);
  const reputationWeight = sqrtWeight(score);
  return {
    eligible: input.eligible,
    base,
    tokenUnits: {
      SKY444T: Math.max(0, input.balances.SKY444T),
      DOGE: Math.max(0, input.balances.DOGE),
      TRUMP: Math.max(0, input.balances.TRUMP),
    },
    tokenUnitWeight: unit,
    tokenWeight,
    reputation: Math.max(0, input.reputation),
    xp: Math.max(0, input.xp),
    reputationScore: score,
    reputationWeight,
    uncapped: base + tokenWeight + reputationWeight,
  };
}

/**
 * Caps each voter at `capShare` of the current total.
 * Iterates because lowering one whale changes the total.
 * A lone voter still holds 100% of that poll; the cap binds once
 * enough voters exist for the share to be feasible.
 */
export function applyVoterCap(weights: number[], capShare = DEFAULT_VOTER_CAP_SHARE): number[] {
  const share = Number.isFinite(capShare) ? Math.min(1, Math.max(0.01, capShare)) : DEFAULT_VOTER_CAP_SHARE;
  let current = weights.map((weight) => (Number.isFinite(weight) && weight > 0 ? weight : 0));
  if (current.length === 0) return current;
  const minVoters = Math.ceil(1 / share);
  if (current.filter((weight) => weight > 0).length < minVoters) return current;

  for (let pass = 0; pass < 12; pass += 1) {
    const total = current.reduce((sum, weight) => sum + weight, 0);
    if (total <= 0) return current;
    const cap = total * share;
    let changed = false;
    current = current.map((weight) => {
      if (weight > cap + 1e-12) {
        changed = true;
        return cap;
      }
      return weight;
    });
    if (!changed) break;
  }
  return current;
}

export function eligibilityReason(input: {
  signedIn: boolean;
  emailVerified: boolean;
  pgpVerified: boolean;
  createdAt: Date | string | null | undefined;
  now?: Date;
}): string | null {
  if (!input.signedIn) return "Sign in to vote.";
  if (!input.emailVerified && !input.pgpVerified) {
    return "Voting requires a verified account: confirm email or sign in with PGP.";
  }
  const created = input.createdAt ? new Date(input.createdAt).getTime() : NaN;
  const now = (input.now ?? new Date()).getTime();
  if (!Number.isFinite(created) || now - created < COMMUNITY_VOTE_MIN_ACCOUNT_AGE_MS) {
    return "Voting opens after the account is at least 24 hours old.";
  }
  return null;
}

export const COMMUNITY_VOTE_TOKEN_META = {
  SKY444T: SKY444T_SEPOLIA,
  DOGE: DOGE_MAINNET,
  TRUMP: TRUMP_SOLANA,
  sky444tDisclaimer: SKY444T_TOKEN.disclaimer,
} as const;

export const COMMUNITY_VOTE_FORMULA_COPY = [
  "Voting power starts at 1 for any signed-in, verified account that is at least 24 hours old.",
  "Token weight sums linked-wallet balances after the admin unit-weight table is applied, then takes a square root.",
  "Reputation weight is the square root of existing reputation plus XP.",
  "Power = 1 + sqrt(token units) + sqrt(reputation + XP).",
  "A single voter cannot exceed the admin cap share of total weight on a poll (default 10%) once enough voters are present.",
  "Weight is snapshotted on the first vote for that poll and stays locked if the choice is changed before close.",
] as const;
