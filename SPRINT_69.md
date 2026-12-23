# SKYCOIN4444 — Sprint 69: merge PGPony walkthrough and unify cyber-noir chrome

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` after Sprint 68 commit `30fca57`. GitHub `main` `35ca880` (PR #9) was merged with a standard merge commit. Financial features stayed disabled. PGP registration stayed fail-closed on this local production build. Founder portraits and founder bio copy on `/about` were not changed. No Railway deploy, Cloudflare change, DNS change, secret edit, push to `main`, or pull-request merge was made.

## Goal
Bring the interactive PGPony walkthrough onto the hardening branch, replace remaining Home and Social purple chrome with the cyber-noir terminal palette, and keep `/login` and `/signup` focused on PGP access.

## Main sync
- Fetched GitHub `blueskyler-a444a/production-skycoin4444` `main` at `35ca880`.
- Merged that commit into the hardening branch without a force-push.
- Resolved the `PgpAuthFlow` conflict by keeping the PR #9 two-column walkthrough and the Sprint 68 overflow, skeleton, and fail-closed PGP behavior.
- `/login` and `/signup` still render the interactive walkthrough. PGPony remains the default recommended tab.

## Visual unification
- Home (`/`) now uses the cyber-noir shell, `#00ff9d` emerald accents, `#f59e0b` amber highlights, and monospace labels. Legacy purple `oklch` chrome, `gradient-psychedelic`, and rainbow headers were removed from that page.
- Social (`/social`) cards, tabs, composer, and empty states now use `#07090d` / `#10141c` surfaces with emerald and amber accents.
- Shared header chrome on those routes uses the same obsidian and emerald treatment.
- `/login` and `/signup` hide the full site navigation, market notice, mobile bottom bar, Hope companion, and voice control. A minimal terminal top-bar keeps the brand mark and a back-to-home link.

## Guardrails
- `client/src/pages/About.tsx` stayed at blob `d6ef3cb4a8bdd5a6ec53b362e17c63c1d74c29d7`.
- Founder portraits and the About bio line `Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC.` were unchanged.
- Home founder story copy was left intact; only surrounding color tokens changed.
- Production defaults stayed fail-closed: `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled.

## Tests
Vitest executed 4455 tests. Static tests executed 418. Release-gate tests executed 285. Combined executed count is 5158.

Live HTTP tests skip when no local server is reachable, so GitHub CI `verify` can run `pnpm test:static` without a production process. With the local server up, those HTTP tests executed and none were skipped.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 4455/4455 |
| `pnpm test:static` | 418/418 with the live server |
| `pnpm release:gate:test` | 285/285 |
| `pnpm build` | pass |
| `node scripts/smoke-verify.mjs` | pass |
| Local `/api/health` | `financialFeaturesEnabled=false`, `pgpRegistrationEnabled=false`, database healthy |
| Local `/api/oauth/login` and `/api/auth/login` | HTTP 410, method `pgp-signed-challenge` |
| Playwright desktop + 390px | 102/102 checks on `/`, `/social`, `/login`, `/signup`, `/boards`, and `/about` |
| `/about` founder portraits | six founder images loaded on desktop and 390px; About source blob unchanged |

Playwright confirmed Home and Social cyber-shell chrome, hidden full navigation on login and signup, the focused top-bar, PGPony as the default walkthrough tab, zero horizontal overflow, and zero CSP console errors.

## Locally rehearsed vs unverified
- Rehearsed locally: main merge, walkthrough, Home/Social chrome, focused auth layout, typecheck, lint, Vitest, static, release-gate, build, smoke-verify, live health flags, HTTP 410 login, and desktop/mobile smoke.
- Unverified from this sprint: promoting this branch to `main`, Sentry event ingest, connected external monitor, and staging fail-closed flags.

## Limitations
- Staging currently reports financial and PGP flags enabled. Production stays fail-closed.
- The platform is still an early-access evaluation candidate, not production-ready.

## Next
1. Keep PR #10 mergeable against `main` `35ca880` and wait for GitHub CI `verify`.
2. Operator review of staging `ENABLE_FINANCIAL_FEATURES` and `ENABLE_PGP_REGISTRATION` / `PGP_REGISTRATION_ENABLED`. Production must stay false.
3. After promoting an approved sprint to `main`, exercise staging with the Railway Staging Verification Checklist.
4. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled in production until independent review.
