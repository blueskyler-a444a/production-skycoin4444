# SKYCOIN4444 — Sprint 49: Remaining audit cleanup, schema hygiene, E2E coverage, and security hardening

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` after the Sprint 48 security and verification commit.

## Baseline
Sprint 48 left these gaps:

- `pnpm audit` reported 34 findings: 0 critical, 0 high, 29 moderate, 5 low.
- `drizzle/schema-extended.ts` was outside the migration journal.
- Auth, admin, messaging, CSP, and fail-closed financial/PGP flows lacked dedicated automated E2E coverage.
- Public mutations, several admin stubs, and leftover marketing copy still needed review.
- Simulated persona generation and investor/ICO documents still overstated the live system.

Financial features and PGP registration stayed disabled throughout this sprint.

## Dependency remediation
Runtime packages were upgraded first, then toolchain packages. Safe overrides now pin `qs@6.17.2`, `uuid@11.1.1`, `mermaid@11.16.1`, `katex@0.18.2`, `semver@7.8.6`, `semver@6.3.2`, and `esbuild@0.28.2`. Direct upgrades include `morgan@^1.12.1` and `vitest@^4.1.12`.

### `pnpm audit` before / after
| Count | Before | After |
| --- | --- | --- |
| Total findings | 34 | 4 |
| Critical | 0 | 0 |
| High | 0 | 0 |
| Moderate | 29 | 4 |
| Low | 5 | 0 |

`pnpm audit` still exits non-zero because four moderate findings remain. They have no safe upgrade path in the current majors:

- `stream-json@1.9.1` via `@solana/web3.js@1.98.4 > jayson@4.3.0` (GHSA-528h-pc64-c93x, GHSA-hqr4-qq8f-hg3x, GHSA-mjw6-4jj6-33hc). The patched releases are `>=3.5.0` / `>=3.6.0`. An override to `3.6.0` breaks jayson's `stream-json/src/streamers/StreamValues` import.
- `cron-parser@4.9.0` via `bullmq@5.79.0` (GHSA-r9w7-75q6-r884). The patched release is `>=5.10.1`. An override removes `parseExpression`, which BullMQ 5 still uses.

## Schema and migration hygiene
- `drizzle.config.ts` now includes both `drizzle/schema.ts` and `drizzle/schema-extended.ts`.
- The 41 actively used extended tables are journaled as `0012_schema_extended_tables`.
- `scripts/db-verify.sh` and `scripts/migration-safety-check.mjs` now require those tables and the `0012` journal entry.
- A fresh MariaDB database applied every migration and created 169 tables.
- Live `pnpm db:verify` confirmed 168 schema tables present, 175 live tables, and the critical columns.
- `pnpm db:backup-drill` restored 175/175 tables.

## Auth, public API, and fail-closed hardening
- Anonymous tRPC mutations fail closed except `auth.logout`.
- Unauthenticated admin procedures return `UNAUTHORIZED`; non-admin callers return `FORBIDDEN`.
- `/api/metrics` and `/api/cache-stats` remain admin-only.
- Private channel reads, payout history, upload, AI stream, and notification stream require authentication.
- Unsigned Stripe tRPC webhooks, ICO stats/leaderboard, marketplace buy, payout approval, ads revenue, governance treasury, and investor KPIs fail closed while financial features are off.
- Public activity feeds no longer include `userId`.
- PGP challenge failures return a generic 401. Registration remains 503.
- Storage proxy rejects traversal keys. `TRUST_PROXY` is honored only when set to `1`.
- Anonymous `/explore` and `/social` no longer bounce to `/`. Those pages called protected `user.suggestedFollows` without a session, and the client treated a missing OAuth URL as `/`. Suggested-follow queries now run only for signed-in users, unauthorized query errors no longer hijack navigation, and unconfigured sign-in falls back to `/signup`.

## E2E and integration coverage
- `server/sprint49-e2e.test.ts` covers auth/session lifecycle, admin authorization, messaging reads, financial fail-closed mutations, unpublished founder metrics, and the new treasury/ads/payout gates.
- `scripts/sprint49-http-e2e.test.mjs` covers live CSP/security headers, admin HTTP gates, messaging rejection, storage traversal, PGP fail-closed responses, and ICO stats.
- `scripts/sprint49-security.test.mjs` locks the auth middleware, schema journal, public-page bounce fix, and unpublished analytics copy.

## Simulated engines and leftover marketing
- Boot-time simulated engines stay disabled. Persona posting and seeding stay disabled. The catalog name `DeFiDegen` was replaced with `MarketNotes`.
- Demo reels with fabricated ATH, staking, and charity claims are no longer seeded.
- High-visibility pages no longer publish fabricated user counts, revenue, treasury, live token prices, genesis-vote results, or search fallback claims. This includes `/about`, `/analytics`, `/advanced-analytics`, `/social`, `/governance`, `/search`, `/enterprise`, `/legendary`, and `/explore`.
- `MARKET_RESEARCH_LEGITIMACY.md`, `IP_VALUATION_NOTES.md`, `DATABASE_MIGRATION_AND_BACKUP.md`, and `ARCHITECTURE.md` now describe unpublished metrics and the journaled schema.

Deeper simulated engines and some secondary preview pages still exist. They are not presented as verified live finance.

## Verified results (2026-12-23)
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 32 files, 2131/2131 passed, with and without `DATABASE_URL` |
| `pnpm test:static` | 166/166 passed with the live server |
| `pnpm release:gate:test` | 117/117 passed |
| `pnpm build` | pass |
| `pnpm audit` | 4 findings: 0 critical, 0 high, 4 moderate, 0 low |
| `node scripts/dependency-audit.mjs` | pass |
| `node scripts/readiness-gate.mjs` | 7/7 |
| `node scripts/migration-safety-check.mjs` | pass |
| Live HTTP security / Sprint 49 E2E | pass against `http://127.0.0.1:3000` |
| Fresh MariaDB migrate | pass, 169 tables |
| `pnpm db:verify` | pass, 168 schema tables present, 175 live tables |
| `pnpm db:backup-drill` | pass, 175/175 tables restored |
| Production smoke | `/api/health` ok and database healthy; financial features and PGP registration disabled |
| Browser check | `/explore`, `/social`, `/enterprise`, `/about`, `/analytics`, `/governance`, `/search`, `/legendary`, `/`, and `/status` render with zero CSP violations |

## Limitations
- Independent security review is still required.
- Four moderate upstream advisories remain until Solana/jayson and BullMQ can take patched `stream-json` and `cron-parser` majors.
- Staging, operator-hosted MySQL, encrypted off-host backups, log aggregation, monitoring, and alerting are not in place.
- Founder images still 503 until object storage is configured.
- OAuth portal variables are unset in this environment, so account creation stops at `/signup`.
- Many simulated engines remain behind preview copy rather than being fully replaced.
- The platform is not production-ready.

## Sprint 50 plan
1. Commission an independent security review of auth, sessions, admin endpoints, CSP, and remaining public APIs.
2. Stand up a staging environment with operator-managed MySQL, encrypted backups, health monitoring, log aggregation, and alerting.
3. Revisit `stream-json` and `cron-parser` when `@solana/web3.js`/`jayson` and `bullmq` publish compatible patched majors.
4. Replace remaining simulated engines and secondary marketing pages rather than only gating them.
5. Configure object storage and the OAuth portal for a real staging sign-in path.
6. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled until those reviews pass.
