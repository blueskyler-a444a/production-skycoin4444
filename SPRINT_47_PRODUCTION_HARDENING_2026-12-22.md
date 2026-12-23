# SKYCOIN4444 — Sprint 47: Production hardening

Date: 2026-12-23

The archive already contained `SPRINT_47_DATABASE_MIGRATION_SAFETY_2026-12-22.md`. This note records the later production-hardening pass against the untouched baseline commit.

## Baseline findings
The imported tree did not pass the real quality gates:

- `pnpm install --frozen-lockfile` failed because `openpgp` was missing from the lockfile importer.
- `pnpm check` failed: invalid session import in `server/_core/sdk.ts`, then 16 remaining type errors.
- Vitest: 8 failed / 2112 passed. Failures were stale cookie expectations, a health test that demanded `healthy` while the database was unavailable, and a secrets test that required live Stripe/OpenAI keys.
- Production HTML referenced unsubstituted analytics placeholders.
- Vite `manualChunks` created circular vendor bundles and crashed the production UI with `Uncaught TypeError: D is not a function`.
- `social44` routes were imported but not mounted; `createPoll` was structurally broken.
- There is no `lint` script in `package.json`.

Static script tests still passed on the baseline, so they were not a substitute for typecheck, install, or runtime verification.

## Delivered
- Restored a frozen lockfile install and made the Docker image use `--frozen-lockfile`.
- Added `.env.example` with financial features and PGP registration defaulted off.
- Fixed type errors, parameterized XP/leaderboard SQL, mounted `social44`, and repaired poll/DM procedures.
- Session TTL is 7 days; production startup requires `JWT_SECRET` of at least 48 characters.
- `/api/cache-stats` requires admin; `/api/metrics` no longer returns a PID; Stripe webhooks fail closed with 503 while financial features are disabled; unconfigured storage returns 503.
- Health checks ping the database and report `unavailable` when MySQL is not configured.
- ErrorBoundary hides stack traces outside development.
- Removed the production frontend crash, analytics placeholders, simulated price quotes, duplicate mobile bottom nav, and the most visible live-ICO / live-mining claims.
- CI now runs `pnpm test:static`.

## Verified results (2026-12-23)
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm test` | 31 files, 2118/2118 passed |
| `pnpm test:static` | 145/145 passed |
| `pnpm release:gate:test` | 117/117 passed |
| `pnpm build` | pass |
| `node scripts/dependency-audit.mjs` | pass (lockfile metadata only) |
| `node scripts/readiness-gate.mjs` | 7/7 |
| `node scripts/migration-safety-check.mjs` | pass |
| Production smoke on port 3000 | `/api/health` degraded, database unavailable; `/api/cache-stats` 401; Stripe webhook 503; storage 503 |
| Browser check | `/`, `/status`, `/system-status`, `/mining` mount on desktop and 390px mobile |

`pnpm audit` still reports 221 findings: 8 critical, 71 high, 117 moderate, 25 low. Notable packages include `drizzle-orm`, `axios`, `vite`, `vitest`, `mysql2`, and `tar`.

## Limitations
- No live MySQL, migrations, or backup/restore drill.
- No independent security review, staging, monitoring, or alerting.
- Helmet CSP remains disabled.
- Many legacy/simulated modules and marketing claims remain outside the pages verified in this sprint.
- Manus OAuth is still required for sign-in; missing `VITE_OAUTH_PORTAL_URL` / `VITE_APP_ID` now fails safe to `/`.
- Founder images still 503 until object storage is configured; the home page now shows a fallback instead of a broken image.
- Financial features and PGP registration stay disabled.

## Sprint 48+ roadmap
1. Provision MySQL, apply migrations, and run a backup/restore drill.
2. Remediate critical/high dependency findings, starting with runtime packages (`drizzle-orm`, `axios`, `mysql2`) and then toolchain packages (`vite`, `vitest`).
3. Enable a reviewed CSP and complete an independent security review of auth, sessions, and remaining admin endpoints.
4. Stand up staging with log aggregation, health monitoring, and alerting.
5. Replace remaining simulated/legacy modules and fabricated marketing copy, including DM inbox mocks and leftover investor/ICO pages.
6. Add browser E2E coverage and an accessibility pass.
7. Keep financial features and PGP registration disabled until those reviews are done.
