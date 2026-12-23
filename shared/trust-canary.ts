export const OFFICIAL_SITE_DOMAINS = ["skycoin4444.com", "staging.skycoin4444.com"] as const;

export const CANARY_STATEMENT = [
  "SKYCOIN4444 WARRANT CANARY",
  "Official domains: skycoin4444.com, staging.skycoin4444.com",
  "This service authenticates with PGP only. Private keys stay on the member device.",
  "SKY444T is a $0-value Ethereum Sepolia testnet token. There is no real-money escrow.",
  "As of the last-verified date, operators have not received a secret gag order that forbids publishing this notice.",
  "If this statement is missing, unsigned when a fingerprint is published, or lists a different domain, treat the host as untrusted.",
].join("\n");

export function normalizeDomain(value: string): string {
  return value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/:\d+$/, "");
}

export function isOfficialDomain(value: string): boolean {
  const host = normalizeDomain(value);
  return (OFFICIAL_SITE_DOMAINS as readonly string[]).includes(host);
}
