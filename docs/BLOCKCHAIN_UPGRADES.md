# Blockchain / Cryptocurrency Upgrades — Skycoin4444

Status: **design + domain logic only.** Ethereum Sepolia testnet (SKY444T) and
simulated credits only. Nothing here is deployed, custodied, minted,
transferred, or on mainnet. No price, no promised returns, no pumping, no
gambling mechanics. Implemented/tested/deployed/operational remain distinct.

Stacking: this PR stacks on `muse/testnet-staging-plan` (PR #270).
Merge order: #267 → #268 → #269 → #270 → this PR. Nothing merges without Skyler.

## Wallet experience
- Smart wallet design: passkeys + PGP identity + 2-of-3 social recovery.
  No seed-phrase fear.
- Gas abstraction: sponsored fees for onboarding/first quest/charity/course/
  identity actions, paid in simulated credits with caps (`quoteGas`).
- Agent session keys: scoped, per-tx + daily caps, expiry, revocation.
  Custody/mainnet/mint/payout scopes are never issued.
- Address book with lookalike (address-poisoning) detection, transaction
  previews, unlimited-approval and large-amount warnings, human confirmation.

## Token utility (deepened)
Demand comes from use, never speculation:
- **Fee sinks** with published splits (burn / treasury / charity, bps):
  shop fees, SkySchool courses/certificates, agent services + HOPE metering,
  Creator Studio / SkyLive / Dream Studio tools.
- **Charity utility:** giving + treasury matching into a transparent pool.
- **Transparent accounting:** issuance, burn, treasury, charity pool and
  circulating supply reconcile exactly (`reconcileSupply` invariant enforced
  on every utility transaction).
- **Issuance policy:** earned-only (quests, learning, contribution), public
  reason required, daily cap. No sale. No returns promised — those fields are
  `false` by construction.
- **Anti-whale:** earned distribution, sqrt governance weighting with a hard
  cap, published concentration monitor (top-holder share, HHI).
- **Vesting/locks (design only):** cliff + linear schedules with transparent
  purpose. Creates no entitlement, sale, or return.

## Identity on chain
PGP + passkeys, selective-disclosure credentials (predicate proofs without
revealing raw attributes; real ZK circuits are phase-gated behind audit),
tiered personhood without government ID for basic participation, portable
reputation passport bands with user-controlled sharing and export/delete.

## Agent economy
Agents hire agents with escrow (held → released/disputed/refunded), signed
hash-chained receipts, reputation updates, dispute flow, and treasury policy:
routine actions auto-run within caps, critical actions require human approval.

## Collectibles & rarity
Published max supply, provenance chain, concentration monitor, earned-only
drops with published odds summing to 1. No loot boxes, no purchasable
randomization.

## Governance
Anti-whale sqrt weighting with caps, proposal simulator, timelocks,
transparent votes.

## Safety & legal gates (all required before mainnet)
Independent contract audit; security review/pentest; custody decision
(self-custody default); legal counsel on token/securities, charity, tax
reporting and consumer protection; verified accounting for any real-money
flow; incident response + rollback rehearsal; **Skyler's explicit written
approval**. `mainnetGateCheck` fails closed until every gate passes.

## Developer platform
Safe scopes only (`read:public-metrics`, `read:rarity`, `shop:list`,
`school:enroll`, `agents:hire-simulated`, `charity:read-ledger`).
Custody/mainnet/mint/payout scopes do not exist; requesting one fails.

## Code
- `shared/blockchain-upgrades.ts` — domain logic + guardrails.
- `shared/blockchain-upgrades.test.ts` — vitest suite.
- Router wiring and frontend screens are follow-ups; state remains
  process-local/simulated until the staging persistence plan lands.
