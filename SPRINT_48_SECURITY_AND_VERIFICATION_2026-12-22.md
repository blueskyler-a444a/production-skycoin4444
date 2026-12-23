# SKYCOIN4444 — Sprint 48: Security remediation, CSP, linting, and MySQL verification

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` after the Sprint 47 production-hardening commit.

## Baseline
Sprint 47 left these gaps:

- `pnpm audit` reported 221 findings: 8 critical, 71 high, 117 moderate, 25 low.
- There was no real `lint` script.
- Helmet CSP was disabled.
- No live MySQL, migration apply, or backup/restore drill had been run in this environment.
- Leftover investor/ICO marketing and simulated modules remained.

Financial features and PGP registration stayed disabled throughout this sprint.

## Dependency remediation
Runtime packages were upgraded first, then toolchain packages, then remaining critical/high transitive packages were pinned with pnpm overrides.

Direct upgrades included `drizzle-orm`, `drizzle-kit`, `axios`, `mysql2`, `vite`, `vitest`, tRPC, `ws`, `zod`, `nanoid`, `compression`, and `postcss`.

Overrides now pin patched transitive versions for packages such as `tar`, `nanoid@3`, `fast-xml-parser`, `path-to-regexp@0.1`, `body-parser`, `lodash`, and `dompurify`. `ws` and `postcss` are exact-pinned to the override versions so the lockfile importer matches `package.json`.

### `pnpm audit` before / after
| Count | Before | After |
| --- | --- | --- |
| Total findings | 221 | 34 |
| Critical | 8 | 0 |
| High | 71 | 0 |
| Moderate | 117 | 29 |
| Low | 25 | 5 |
| Advisories | 196 | 33 |

`pnpm audit` still exits non-zero because moderate and low findings remain. Notable leftovers include `mermaid`, `qs`, `stream-json`, `vitest`/`@vitest/mocker`, `morgan`, `semver`, `esbuild`, `katex`, and `cron-parser`.

## Lint gate
- Added ESLint 10 with a high-severity rule set and `pnpm lint` = `eslint . --max-warnings=0`.
- CI now runs `pnpm lint`.
- TypeScript `no-undef` is off because `tsc` already covers undefined identifiers.
- High-severity issues found on the first enforceable run were fixed, including unreachable code, case-block declarations, and unsafe regex spacing in release scripts.

## Content Security Policy and endpoint hardening
- Production Helmet CSP is enabled. Development CSP stays off because Vite injects inline/HMR scripts.
- Production `script-src` is `'self'` plus a startup SHA-256 hash of the inline Manus runtime script.
- Styles allow `'unsafe-inline'` and Google Fonts. `upgrade-insecure-requests` is omitted so local HTTP smoke still works.
- `/api/metrics` now requires admin, matching `/api/cache-stats`. `/system-status` reads public `/api/health` only.
- Session cookies remain httpOnly / SameSite=Lax. PGP registration remains unconditionally 503. Stripe webhooks remain 503 while financial features are off.

Browser verification on the production server found zero CSP console violations on `/`, `/status`, `/system-status`, and `/mining`. Those pages mounted on desktop; `/` also mounted at 390px. Home still logs 503s for founder images because object storage is not configured.

## Database and migration verification
MariaDB 10.11 was available in this VM. Docker was not. systemd could not start MariaDB, so `mariadbd` was started manually on `127.0.0.1:3306`.

What was verified against a real database:

- Drizzle migrations `0000`–`0011` applied.
- `0008`–`0010` needed statement breakpoints; `0010` was added to the journal; `0011` creates the 42 `schema.ts` tables that earlier migrations never created.
- `scripts/db-verify.sh` confirmed all 127 `schema.ts` tables are present.
- `/api/health` moved from database `unavailable` / overall `degraded` to database `healthy` / overall `ok`.
- `scripts/db-backup-restore-drill.sh` dumped 128 tables, restored them into a disposable database, matched the table count, and dropped the copy.

Honest remaining database gaps:

- `drizzle/schema-extended.ts` is still outside `drizzle.config.ts`.
- Production hosting, encrypted off-host backups, and PITR are not configured here.
- The local verification database is an evaluation instance, not a production deployment.

## Simulated modules and investor/ICO copy
- Rewrote leftover fabricated investor metrics, investor-room tokenomics/price/private-sale copy, knowledge-base ICO answers, and high-visibility nav labels.
- Disabled the mock DM inbox and pointed users at `/messages`.
- Removed fabricated profile-wallet activity, weekly SKY totals, and earn-task rewards.
- Added simulated-preview banners to remaining mock pages such as API keys, dating, creator profile, webhooks, unified messaging, and language-exchange previews.
- Financial features and PGP registration remain disabled pending external review.

Some deeper simulated engines and marketing documents still exist. They are not presented as verified live finance.

## Verified results (2026-12-23)
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 31 files, 2118/2118 passed |
| `pnpm test:static` | 155 passed, 1 skipped without `SPRINT48_BASE_URL` |
| `pnpm release:gate:test` | 117/117 passed |
| `pnpm build` | pass |
| `pnpm audit` | 34 findings: 0 critical, 0 high, 29 moderate, 5 low |
| `node scripts/dependency-audit.mjs` | pass |
| `node scripts/readiness-gate.mjs` | 7/7 |
| `node scripts/migration-safety-check.mjs` | pass |
| Live HTTP security test | pass against `http://127.0.0.1:3000` |
| `pnpm db:verify` | pass, 127 schema tables present |
| `pnpm db:backup-drill` | pass, 128 tables restored |
| Production smoke | `/api/health` ok and database healthy; `/api/cache-stats` 401; `/api/metrics` 401; PGP register 503; Stripe webhook 503 |
| Browser check | `/`, `/status`, `/system-status`, `/mining` render with zero CSP violations |

## Limitations
- Independent security review is still required.
- Moderate/low dependency findings remain.
- Staging, log aggregation, monitoring, and alerting are not in place.
- Founder images still 503 until object storage is configured.
- Many simulated engines remain behind preview copy rather than being fully replaced.
- The platform is not production-ready.

## Sprint 49 plan
1. Remediate remaining moderate/low advisories that have safe upgrade paths, starting with runtime packages (`qs`, `morgan`, `uuid`) and then toolchain packages (`vitest`, `esbuild`, `mermaid`).
2. Commission an independent security review of auth, sessions, admin endpoints, CSP, and remaining public APIs.
3. Stand up a staging environment with operator-managed MySQL, encrypted backups, health monitoring, log aggregation, and alerting.
4. Bring `drizzle/schema-extended.ts` into the migration journal or explicitly retire unused extended tables.
5. Replace remaining simulated engines and leftover marketing documents rather than only gating them.
6. Add browser E2E coverage for auth, messaging, and the gated financial routes.
7. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled until those reviews pass.
