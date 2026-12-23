# SKYCOIN4444 — Sprint 65: executed coverage, 410 legacy login, and live checklist

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` from Sprint 64 commit `1543bfb5ee0cdae7fe72d0e91e3f7a6901d094c7`. Financial features stayed disabled in this repository. PGP registration stayed unconditionally disabled. Founder portraits on `/about` were not changed. No Railway deploy, Cloudflare change, DNS change, secret edit, GitHub promotion to `main`, or public go-live was made.

## Goal
Scale genuine executed tests toward 4,444, fail-close leftover OAuth login to the live PGP-only contract, and update the production checklist from verified live infrastructure.

## Auth and fail-closed login
Live `skycoin4444.com` and `staging.skycoin4444.com` already return HTTP 410 for legacy OAuth and password login. This branch previously still exchanged OAuth codes.

- `server/_core/oauth.ts` now returns HTTP 410 for `/api/oauth/callback`, `/api/oauth/login`, `/api/oauth/authorize`, `/api/auth/login`, `/api/auth/register`, `/api/auth/oauth`, `/api/login`, and `/api/register`.
- The 410 body is `{ error, login: "/login", method: "pgp-signed-challenge" }`.
- PGP registration still returns 503. Challenge, verify, revoke, guidance, and logout stay on the signed-challenge path.
- `getLoginUrl()` now returns `/login`. `/signup` explains PGP signed-challenge login and does not launch an OAuth portal.
- Production health still reports `financialFeaturesEnabled=false` and `pgpRegistrationEnabled=false`.

## Live infrastructure verified 2026-12-23
- Cloudflare zones answer for `skycoin4444.com`, `.net`, `.info`, and `.store`.
- Apex CNAME points at Railway production. `staging.skycoin4444.com` CNAME points at Railway staging.
- `www.skycoin4444.com` and the `.net` / `.info` / `.store` hosts return HTTP 301 to `https://skycoin4444.com/`.
- Production probes return HTTP 200. Production health reports financial features and PGP registration disabled.
- Railway staging variable names include `SENTRY_DSN`, `VITE_SENTRY_DSN`, and `SENTRY_ENVIRONMENT`. Values were not read or committed.
- Production Railway variables do not include Sentry DSNs.
- Staging health currently reports `financialFeaturesEnabled=true` and `pgpRegistrationEnabled=true`. That is an operator finding. This sprint did not change Railway variables.
- Deployed `main` commit is `f33e359`. `/api/runtime-config` on the live hosts returns 404 because that build does not include this branch's Sentry runtime route. Sentry event ingest was not confirmed.

## Tests
Executed coverage now includes:

- PGP fingerprint, challenge-id, and signature validators, plus OpenPGP detached-signature round trips.
- HTTP 410 matrices for legacy login routes.
- In-memory rate-limiter allow, block, reset, and isolation behavior.
- Admin and protected tRPC guards.
- Sky School quiz scoring, including the 70% pass mark.
- Charity impact math and fail-closed donate/vote/donor paths.
- HOPE AI inference, sentiment, disclosure, and LLM fallback.
- Wallet send and initiate fail-closed guards.
- Express 400/404/500 error contracts.
- Sentry PII scrubbing matrices.

Vitest executed 2725 tests, up from 2353 in Sprint 64. Static tests executed 274. Release-gate tests executed 141. Combined executed count is 3140, which moved past 3,100 without padded assertions.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 2725/2725 |
| `pnpm test:static` | 274/274 with the live server |
| `pnpm release:gate:test` | 141/141 |
| `pnpm build` | pass |
| Live HTTP security / CSP | pass against `http://127.0.0.1:3000` |
| `node scripts/smoke-verify.mjs` | pass |
| Live DNS / redirects / production probes | pass |

## Locally rehearsed vs unverified
- Rehearsed locally: 410 login routes, PGP validation, probes, founder media, smoke shells, and executed unit/integration suites.
- Verified live: Cloudflare DNS, alias 301s, staging and production probes, production fail-closed health flags, staging Sentry DSN variable names.
- Unverified from this sprint: promoting this branch to `main`, Sentry event ingest, connected external monitor, and staging fail-closed flags.

## Limitations
- Combined executed tests are 3140, short of 4,444. Further coverage should stay real and unpadded.
- Staging currently reports financial and PGP flags enabled. Production stays fail-closed.
- This repository still has no browser PGP signing UI. `/signup` now tells the truth about that gap.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 66 recommendations
1. Operator review of staging `ENABLE_FINANCIAL_FEATURES` and `ENABLE_PGP_REGISTRATION` / `PGP_REGISTRATION_ENABLED`. Production must stay false.
2. After promoting an approved sprint to `main`, exercise staging with the Railway Staging Verification Checklist.
3. Confirm Sentry ingest on staging without committing DSN values, then decide whether production should receive a DSN.
4. Connect `/api/live` and `/api/ready` to an external monitor.
5. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled in production until independent review.
