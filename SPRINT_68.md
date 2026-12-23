# SKYCOIN4444 — Sprint 68: visual polish, catalog honesty, and staging readiness

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` after Sprint 67 commit `bd11153`. Financial features stayed disabled. PGP registration stayed fail-closed on this local production build. Founder portraits on `/about` were not changed. No Railway deploy, Cloudflare change, DNS change, secret edit, push to `main`, or pull request was made.

## Goal
Polish the merged and core routes, remove remaining live-sounding catalog claims, and rehearse staging-ready deploy configs without promoting this branch.

## Honesty
- `/economy` now labels the dashboard as a sandbox economy. Ledger cards and simulator outputs use modeled allocations, not live cash or production revenue.
- `/marketplace` labels USD figures as modeled catalog preview prices. Trust and escrow scores are catalog preview labels. Add-to-cart and checkout stay fail-closed while `ENABLE_FINANCIAL_FEATURES` is false. The server also rejects sandbox cart mutations in that state.
- `/sky-school` and `/economy` disable paid checkout unless the sandbox flag is on and the visitor is signed in. Loading and error states were added.
- `/gaming` and `/gaming-for-charity` now say stored leaderboard and stored scores.
- `/video` shows stored stream records. Live ingest stays unpublished.
- Home, Explore, `index.html`, and the web manifest no longer describe unpublished live experiences as current activity.
- Leftover dating, age-gated, and AI/ops simulator pages still use `HonestPreviewPage` or stored-data copy. `/wallet` and `/mining` still refuse invented balances.

## Polish
Core and merged routes received overflow-safe spacing, cyber-shell consistency, and clearer empty/loading/error copy on `/`, `/login`, `/signup`, `/boards`, `/economy`, `/marketplace`, `/school`, `/status`, `/mining`, `/wallet`, `/explore`, `/social`, and messaging. `/about` portraits and layout were left unchanged.

## Staging readiness
- Caddy still redirects `www` and the `.net` / `.info` / `.store` aliases to `https://skycoin4444.com`, and staging uses `Caddyfile.staging`.
- `caddy validate` passed for both Caddyfiles.
- `.env.example`, `.env.production.example`, and staging templates keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration flags false.
- `GO_LIVE_RUNBOOK.md` now describes PGP-only login and HTTP 410 legacy OAuth routes. Leftover OAuth credential rotation wording was removed.
- Local `/api/health` reported `financialFeaturesEnabled=false`, `pgpRegistrationEnabled=false`, and a healthy database.
- Local `/api/oauth/login` returned HTTP 410.
- Read-only probes: production `https://skycoin4444.com/api/health` stayed fail-closed. Staging `https://staging.skycoin4444.com/api/health` still reports both flags true. This sprint did not change Railway, DNS, or Cloudflare.

## Tests
Vitest executed 4452 tests. Static tests executed 405. Release-gate tests executed 272. Combined executed count is 5129.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 4452/4452 |
| `pnpm test:static` | 405/405 with the live server |
| `pnpm release:gate:test` | 272/272 |
| `pnpm build` | pass |
| `pnpm audit` | 1 moderate finding in `cron-parser@4.9.0`; 0 critical/high/low |
| `node scripts/readiness-gate.mjs` | 7/7 |
| `pnpm db:migrate` and `pnpm db:verify` | pass |
| `node scripts/smoke-verify.mjs` | pass, including `/economy`, `/boards`, `/marketplace`, `/sky-school`, `/gaming`, `/wallet`, `/messages`, `/social` |
| Local `/api/health` | `financialFeaturesEnabled=false`, `pgpRegistrationEnabled=false`, database healthy |
| Local `/api/oauth/login` | HTTP 410 |
| Playwright desktop + 390px | requested core and merged routes passed with zero overflow, zero CSP violations, and zero broken images |
| `/about` founder portraits | all five bundled `/media/founder-*.jpg` images loaded on desktop and 390px |
| `/school` | client redirect landed on `/sky-school` |

## Follow-up after route audits
Late visual and catalog audits confirmed the first Sprint 68 pass, then remaining in-scope gaps were closed:
- Home now says stored sessions and Plan a room. Platform-count failures show a retry instead of silent zeros.
- Explore trending, stored-stream, and creator panels use `surface-card` instead of the unimported `.card` class.
- Economy KPI cards stay hidden until the ledger query succeeds, and the GMV / revenue labels are marked sandbox.
- Ecosystem education, social, and commerce taglines no longer imply earnings, live status, or open checkout.
- Marketplace vendor badges and featured slots are labeled catalog preview, with loading and error copy.
- `/status` links to local `/system-status` probes. Boards use a single-column catalog on narrow screens. Social stacks the 18+ toggle under the tabs on mobile. The Hope companion sits above the mobile bottom bar.

Re-run gates after this follow-up: Vitest 4452/4452, static 405/405, release-gate 272/272, smoke-verify pass, Playwright desktop and 390px pass on the changed routes, founder portraits unchanged.

## Guardrails
- `/about` founder portraits were not changed.
- Production defaults stayed fail-closed: `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled.
- No secrets or DSN values were committed.

## Locally rehearsed vs unverified
- Rehearsed locally: honesty copy, fail-closed cart and school checkout, Caddy validation, migrations, smoke shells, CSP, live health flags, HTTP 410 login, and desktop/mobile smoke.
- Unverified from this sprint: promoting this branch to `main`, Sentry event ingest, connected external monitor, and staging fail-closed flags.

## Limitations
- Staging currently reports financial and PGP flags enabled. Production stays fail-closed.
- The platform is still an early-access evaluation candidate, not production-ready.

## Next
1. Operator review of staging `ENABLE_FINANCIAL_FEATURES` and `ENABLE_PGP_REGISTRATION` / `PGP_REGISTRATION_ENABLED`. Production must stay false.
2. After promoting an approved sprint to `main`, exercise staging with the Railway Staging Verification Checklist.
3. Confirm Sentry ingest on staging without committing DSN values.
4. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled in production until independent review.
