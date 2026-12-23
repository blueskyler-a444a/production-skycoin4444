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
- Home Live Resources now keeps a System Status card that links to `/status` and one flagship repository card for `https://github.com/blueskyler-a444a/production-skycoin4444`. The leftover `Final-intergation-shadowchat-`, `Skycoin-done-444-fix`, and `SKYCOIN4444-Final-Integration.zip` cards, plus the `Development checkpoint · Feature availability and launch status are disclosed honestly` footer line, were removed. The same leftover archive links were removed from `AppLayout`.

## Guardrails
- `client/src/pages/About.tsx` stayed at blob `d6ef3cb4a8bdd5a6ec53b362e17c63c1d74c29d7`.
- Founder portraits and the About bio line `Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC.` were unchanged.
- Home founder story copy was left intact; only surrounding color tokens changed.
- Production defaults stayed fail-closed: `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled.

## Tests
Vitest executed 4455 tests. Static tests executed 422. Release-gate tests executed 289. Combined executed count is 5166.

Live HTTP tests skip when no local server is reachable, so GitHub CI `verify` can run `pnpm test:static` without a production process. With the local server up, those HTTP tests executed and none were skipped.

GitHub CI `verify` on `5b5fca7` failed because application tests need `JWT_SECRET` and a migrated MariaDB. CI now starts MariaDB 10.11, generates a CI-only session secret, and applies Drizzle migrations before `pnpm test`. A local rehearsal against a freshly migrated empty MariaDB executed 4455/4455 Vitest tests.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 4455/4455 |
| `pnpm test:static` | 422/422 with the live server |
| `pnpm release:gate:test` | 289/289 |
| `pnpm build` | pass |
| `node scripts/smoke-verify.mjs` | pass |
| Local `/api/health` | `financialFeaturesEnabled=false`, `pgpRegistrationEnabled=false`, database healthy |
| Local `/api/oauth/login` and `/api/auth/login` | HTTP 410, method `pgp-signed-challenge` |
| Playwright desktop + 390px | 108/108 checks on `/`, `/social`, `/login`, `/signup`, `/boards`, and `/about` |
| `/about` founder portraits | six founder images loaded on desktop and 390px; About source blob unchanged |
| Home Live Resources | leftover archive cards and checkpoint footer absent; System Status opens `/status` |

Playwright confirmed Home and Social cyber-shell chrome, hidden full navigation on login and signup, the focused top-bar, PGPony as the default walkthrough tab, zero horizontal overflow, and zero CSP console errors. Desktop and 390px Home checks also confirmed the leftover archive cards and checkpoint footer were gone, and that System Status links to `/status`.

## Locally rehearsed vs unverified
- Rehearsed locally: main merge, walkthrough, Home/Social chrome, focused auth layout, leftover archive-card removal, typecheck, lint, Vitest, static, release-gate, build, smoke-verify, live health flags, HTTP 410 login, desktop/mobile smoke, and a fresh MariaDB migrate plus Vitest rehearsal.
- Unverified from this sprint until GitHub reports it: CI `verify` on the follow-up commit, promoting this branch to `main`, Sentry event ingest, connected external monitor, and staging fail-closed flags.

## Limitations
- Staging currently reports financial and PGP flags enabled. Production stays fail-closed.
- The platform is still an early-access evaluation candidate, not production-ready.

## Next
1. Keep PR #10 mergeable against `main` `35ca880` and confirm GitHub CI `verify` after the MariaDB and session-secret workflow change.
2. Operator review of staging `ENABLE_FINANCIAL_FEATURES` and `ENABLE_PGP_REGISTRATION` / `PGP_REGISTRATION_ENABLED`. Production must stay false.
3. After promoting an approved sprint to `main`, exercise staging with the Railway Staging Verification Checklist.
4. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled in production until independent review.
