/**
 * Shared wallet-link constants for SKY444T, DOGE, and official TRUMP.
 * Sprint 97 can import this module instead of duplicating chain ids or mints.
 */

export const SKY444T_SEPOLIA = {
  symbol: "SKY444T",
  chain: "evm" as const,
  chainId: 11155111,
  network: "Ethereum Sepolia",
  contractAddress: "0x2a6a0CdB97256a2822Fb83071Dd8615823c37885",
  /** On-chain ERC-20 decimals from the published Sepolia contract. */
  decimals: 18,
} as const;

export const DOGE_MAINNET = {
  symbol: "DOGE",
  chain: "doge" as const,
  decimals: 8,
} as const;

/**
 * Official TRUMP Solana mint, confirmed on https://www.gettrumpmemes.com
 * (FAQ: CA 6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN).
 */
export const TRUMP_SOLANA = {
  symbol: "TRUMP",
  chain: "solana" as const,
  mint: "6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN",
  decimals: 6,
  officialSource: "https://www.gettrumpmemes.com",
} as const;

export const LINKABLE_CHAINS = ["evm", "solana", "doge"] as const;
export type LinkableChain = (typeof LINKABLE_CHAINS)[number];

export const WALLET_LINK_TTL_MS = 10 * 60 * 1000;
export const BALANCE_CACHE_TTL_MS = 60 * 1000;
export const RPC_TIMEOUT_MS = 8_000;

export function walletLinkMessage(input: {
  userId: number;
  chain: LinkableChain;
  address: string;
  nonce: string;
  issuedAt: string;
}): string {
  return [
    "SKYCOIN4444 WALLET LINK",
    `User: ${input.userId}`,
    `Chain: ${input.chain}`,
    `Address: ${input.address}`,
    `Nonce: ${input.nonce}`,
    `Issued: ${input.issuedAt}`,
    "Purpose: Prove ownership of this address. This is not a transaction.",
  ].join("\n");
}
