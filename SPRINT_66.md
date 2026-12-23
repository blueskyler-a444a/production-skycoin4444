# SKYCOIN4444 — Sprint 66: executed coverage, SQL binding, and session minting

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` from Sprint 65 commit `5b11920`. Financial features stayed disabled in this repository. PGP registration stayed unconditionally disabled. Founder portraits on `/about` were not changed. No Railway deploy, Cloudflare change, DNS change, secret edit, GitHub promotion to `main`, or public go-live was made.

## Goal
Scale genuine executed tests past 3,800 combined toward the 4,444 individually executed target, covering API/tRPC contracts, sanitization, CSRF/CSP, schema integrity, HOPE AI safety, Sky School and charity invariants, gaming/social/messaging authorization, and Sentry PII edge cases.

## Production repairs uncovered by the new tests
- Sky School and gaming routers were calling Drizzle `execute(sql, params)`. Drizzle ignored the parameter array, so quiz progress, course listing, and score writes could fail or silently return empty catch results. Those queries now go through mysql2 `promise().execute`.
- Gaming achievement token awards ignored `ENABLE_FINANCIAL_FEATURES`. Achievement SKY444 credits now stay off unless that flag is true. Score rewards were already fail-closed.
- Session minting required a non-empty `appId` and `name`. An unset `VITE_APP_ID` or a nameless PGP user produced a cookie that `verifySession` rejected. `ENV.appId` now defaults to `skycoin4444`, and session names fall back to the openId.

## Tests
Executed coverage now includes:

- Shared validation, sanitization, RBAC, pagination, upload, and slug rules.
- Production CSP/security headers, CORS allowlisting, canonical alias redirects, CSRF single-use tokens, cron bounds, and storage traversal rejection.
- Anonymous and protected tRPC contracts, input bounds for posts, comments, DMs, quizzes, HOPE chat, gaming scores, and charity donations.
- Journaled migrations `0000`–`0014`, live MariaDB table/column presence, and idempotent schema reads.
- HOPE AI memory caps, breakthrough detection, LLM fallback, and prompt hygiene.
- Sky School 70% pass-mark invariants and charity impact coercion.
- Session JWT round-trip, tamper rejection, and PGP validator matrices.
- Sentry PII scrubbing for nested events, fragment keys, bearer tokens, and DSN parsing.
- Live HTTP checks for CSP, fail-closed health flags, runtime-config without a DSN, HTTP 410 login, JSON 404s, and founder media.

Vitest executed 3309 tests, up from 2725 in Sprint 65. Static tests executed 320. Release-gate tests executed 187. Combined executed count is 3816, which moved past 3,800 without padded assertions.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 3309/3309 |
| `pnpm test:static` | 320/320 with the live server |
| `pnpm release:gate:test` | 187/187 |
| `pnpm build` | pass |
| Local `/api/health` | `financialFeaturesEnabled=false`, `pgpRegistrationEnabled=false` |
| Local `/api/auth/login` | HTTP 410 |

## Guardrails
- `/about` founder portraits were not changed.
- Production defaults stayed fail-closed: `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled.
- No secrets or DSN values were committed.

## Locally rehearsed vs unverified
- Rehearsed locally: CSP/CORS, tRPC bounds, live MariaDB schema, Sky School quiz persistence, session minting, probes, founder media, and executed unit/integration suites.
- Unverified from this sprint: promoting this branch to `main`, Sentry event ingest, connected external monitor, and staging fail-closed flags.

## Limitations
- Combined executed tests are 3816, short of 4,444. Further coverage should stay real and unpadded.
- Staging currently reports financial and PGP flags enabled. Production stays fail-closed.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 67 recommendations
1. Keep adding genuine executed tests toward 4,444 without synthetic assertions.
2. Operator review of staging `ENABLE_FINANCIAL_FEATURES` and `ENABLE_PGP_REGISTRATION` / `PGP_REGISTRATION_ENABLED`. Production must stay false.
3. After promoting an approved sprint to `main`, exercise staging with the Railway Staging Verification Checklist.
4. Confirm Sentry ingest on staging without committing DSN values.
5. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled in production until independent review.
