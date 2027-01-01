# Security Policy

Skycoin4444 is an early-access, testnet/simulation ecosystem in active
development. This policy describes how to report security issues and what
is — and is not — supported today. It is not a certification, audit, or
guarantee of safety.

## Current status (honest)

- Main branch contains merged PRs #267–#280 and follow-up sprint work.
  Merged and CI-green does not mean deployed or operational.
- SKY444T is Ethereum Sepolia **testnet only**. There is no mainnet token,
  exchange listing, real-money trading, market price, or promised return.
- Nothing in this repository is deployed to production by these merges.
  Railway staging is planned/prepared (see `.env.railway.staging.example`
  and `docs/TESTNET_STAGING_RUNBOOK.md`) but **not deployed**; hosting,
  domain, budget, and public-deployment approval remain owner decisions.
- Persistence for Wave 1 remains in-memory until the manual staging
  migration is hand-applied and verified in a real staging database.
- Payments, payouts, custody, minting, and mainnet operations are
  disabled/fail-closed and gated on legal review, security audits,
  custody/accounting decisions, and explicit owner approval.
- No gambling mechanics (legacy wagering routes disabled, see docs/LEGACY_GAMBLING_AUDIT.md), token pumping, fake engagement, or dark patterns.

## Supported versions

There are no numbered production releases yet. Security fixes are
prioritized as follows:

| Version / branch | Supported |
| --- | --- |
| `main` (latest merged) | Yes — best effort, pre-release |
| Open pull-request branches | Best effort, may be rebased or closed |
| Older commits, forks, demo/Space copies | No |
| Any claimed "production" deployment not linked from this repo | No — verify before trusting |

When versioned releases begin, this table will list supported release
lines explicitly. Until then, do not treat any build as a supported
production release.

## Reporting a vulnerability

Please report privately. Do not publish unpatched vulnerabilities, exploit
issues against real users, access accounts or data without authorization,
disrupt services, or share private keys, passwords, tokens, or personal
data in a report.

**Contact:** `[COUNSEL/OWNER TO CONFIRM: private security contact]`

No security contact address is published yet, and none should be guessed
from other project pages. Until the owner confirms a private channel,
use GitHub's private vulnerability reporting for this repository if it is
enabled in repository settings; if it is not enabled, open a minimal
public issue asking for a private channel **without** including exploit
details, credentials, or personal data.

Please include, where safe:

- Affected component, file, route, or commit.
- Safe reproduction steps (testnet/simulation only).
- Expected vs. actual behavior and potential impact.
- Whether any real user data, funds, or credentials could be affected.
- Suggested fix, if known.

## Response process (targets, not guarantees)

1. Acknowledge receipt when a private channel is confirmed.
2. Triage severity and affected scope.
3. Fix on a branch with tests and CI evidence.
4. Merge green-only; deploy only through the staging/production gates.
5. Disclose after a fix is available, crediting reporters who wish it.

No response-time SLA is promised while the project is pre-release and
the private contact above is unconfirmed.

## Scope

In scope: this repository's code, its CI configuration, and staging
environments the owner explicitly authorizes for testing.

Out of scope: third-party services (including GitHub, Railway, wallet
providers, and RPC providers), social-media accounts, other people's
deployments or forks, denial-of-service testing, social engineering,
and any testing against real funds, mainnet contracts, or real user data.

## Security practices in this repo

- Fail-closed configuration validation for staging (Sepolia chain
  `11155111` only; dangerous financial/mainnet flags blocked).
- Tightened CSP `connect-src` allowlist; exact origins only.
- Rate limits, abuse controls, and moderation queues where agents cannot
  final-ban; critical actions require human approval.
- Secrets by name/presence in checks; never commit `.env` files, private
  keys, seed phrases, tokens, or production credentials.
- Founding-user logic stores no personal data; waitlist handles are
  pseudonyms and intake text is redacted.
- Paper trading is simulated only, with risk limits and a kill switch.

## Responsible disclosure

Good-faith research that respects privacy, avoids disruption, and gives
reasonable time to fix before disclosure is welcome. This policy does not
authorize access to systems or data you do not own, and it is not legal
advice.
