# SKYCOIN4444 — Sprint 64: env-gated Sentry, probe hardening, and leftover honesty

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` from Sprint 63 commit `68f4c1c7718c151137893fe05ff1f1790ca056a0`. Financial features and PGP registration stayed disabled. Founder portraits on `/about` were not changed. No Railway deploy, Cloudflare change, DNS change, secret edit, GitHub promotion to `main`, or public go-live was made.

## Goal
Wire optional, env-gated Sentry on the server and browser, keep probes monitor-ready, close remaining unguarded admin procedures and leftover live-stream claims, and add executed tests without enabling financial or PGP flags.

## Sentry wiring
`@sentry/node@11.29.0` and `@sentry/react@11.29.0` are optional. No DSN or secret is committed.

- Server init reads `SENTRY_DSN`. Browser init reads a runtime HTML meta tag injected from `SENTRY_DSN` or `VITE_SENTRY_DSN`, then falls back to `VITE_SENTRY_DSN`.
- When both DSNs are unset or invalid, neither SDK initializes. The live server returned `/api/runtime-config` `{ "sentryEnabled": false, "sentryIngestOrigin": null }`, the SPA meta tag was empty, and Playwright recorded zero Sentry network calls.
- Invalid DSNs are rejected: non-HTTPS except localhost, missing public key, embedded password, query/hash, and non-numeric project IDs.
- `GET /api/runtime-config` returns only `{ sentryEnabled, sentryIngestOrigin }` and never the DSN or public key.
- Production CSP `connect-src` keeps the existing `'self' https: wss: ws:` policy and adds the exact ingest origin only when a valid DSN is configured. Unit tests cover unset, invalid, and mock configured DSNs. Live UI with DSN unset reported zero CSP violations.
- `beforeSend` / `beforeBreadcrumb` scrub authorization, cookies, tokens, PGP/private-key blocks, JWTs, emails, and related PII. Sentry 11 `dataCollection` keeps default PII collection off.
- ErrorBoundary, tRPC `onError`, Express 500s, and process-level handlers call capture helpers that no-op while Sentry is disabled. HTTP and tRPC contracts were not changed.
- `scripts/check-prod-env.mjs` accepts a blank DSN and rejects an invalid one.

## Operational and leftover honesty
- `/api/live`, `/api/ready`, and `/api/health` send `Cache-Control: no-store`. Live curls returned `live`, `ready` with a healthy database, and health `ok` with `financialFeaturesEnabled=false` and `pgpRegistrationEnabled=false`.
- `skySchool.seedCourses`, translation cache controls, `aiPersonas.runCycle`, `aiPersonas.seedIfEmpty`, `algorithm.analyzeFraud`, and `algorithm.getRunningTests` are admin-only.
- School stats no longer invent token rewards. Translation cache stats no longer publish fake `92.3%` / `245ms` figures.
- `/stories`, `/vod-archive`, `/create/live`, and `/streaming` present stored or unpublished states. Stories filter tabs wrap on 390px. The create-stream header button stays fully visible on 390px.
- `bullmq@5.79.0` still depends on `cron-parser@4.9.0`. No clean patched upgrade passed every gate, so the lockfile stayed pinned. `assertSafeCronExpression` now also rejects out-of-range numeric and named fields, including `99 99 99 99 99`, `60 0 * * *`, and `0 24 * * *`. Scheduling remains admin-only.

## Tests
Executed coverage now includes:

- Sentry DSN parsing, CSP origin derivation, runtime-config redaction, HTML meta injection, PII scrubbing, and unset/invalid DSN no-ops.
- Health probe payload contracts and `no-store` cache control.
- Admin guards for school seeding, translation cache, persona seeding/cycles, and fraud/A-B admin queries.
- Journaled migrations `0000`–`0014`.
- Cron validation edge cases, including DoS-style unbounded lists and out-of-range fields.
- Live HTTP checks for probes, runtime config, rewritten leftover shells, and founder JPEGs.

Vitest executed 2353 tests, up from 2153 in Sprint 63. Static tests executed 260. Release-gate tests executed 127. Combined executed count is 2740, which moved toward 4,444 without padded assertions.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 2353/2353 |
| `pnpm test:static` | 260/260 with the live server |
| `pnpm release:gate:test` | 127/127 |
| `pnpm build` | pass |
| Live HTTP security / CSP | pass against `http://127.0.0.1:3000` |
| `node scripts/smoke-verify.mjs` | pass |
| `caddy validate` | pass for production and staging with `CADDY_ACME_EMAIL` set |
| `pnpm db:verify` | pass, 170 schema tables present, 181 live tables |
| Backup / encrypted backup drills | not re-run; migrations and backup scripts were not touched |
| `pnpm audit` | exit 1; 1 moderate, 0 critical/high/low/info |
| Browser CSP / overflow / images | pass on desktop and 390px for Sprint 64 routes, founder media, and Sentry-disabled shells |

Checked pages reported zero CSP console violations, zero horizontal overflow, zero broken images, empty Sentry runtime meta, and zero Sentry ingest requests while the DSN was unset. `/about` still rendered six founder images.

Screenshots are under `/opt/cursor/artifacts/s64/` and `/opt/cursor/artifacts/s64_*`. Walkthrough video: `/opt/cursor/artifacts/s64_honest_routes_walkthrough.webm`.

## Locally rehearsed vs unverified
- Rehearsed locally: MariaDB verify, live HTTP, Caddy syntax, bundled founder media, smoke probes, Sentry-disabled runtime config, and browser CSP/overflow/image checks.
- Unverified from this sprint: promoting this branch to `main`, a production migration pass, configured S3/R2 bucket, connected external monitor, a live Sentry DSN, and the IONOS → Cloudflare nameserver switch.

## Limitations
- Object storage is still unconfigured in this environment.
- Sentry stays disabled until an operator supplies a DSN in the host environment.
- Railway currently serves GitHub `main`, not this hardening branch, until the operator promotes an approved sprint.
- Independent review, connected monitoring, one remaining moderate `cron-parser` advisory, and live domain go-live remain open.
- Combined executed tests are 2740, short of 4,444. Further coverage should stay real and unpadded.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 65 recommendations
1. After the operator promotes an approved newer sprint to `main`, exercise staging on `staging.skycoin4444.com` with the Railway Staging Verification Checklist.
2. Connect `/api/live` and `/api/ready` to an external monitor using the runbook intervals.
3. If error tracking is wanted, set `SENTRY_DSN` only in the host environment and confirm ingest plus CSP on staging.
4. Complete the IONOS → Cloudflare nameserver switch for `skycoin4444.com`, then run `bash scripts/post-dns-check.sh`. Do not change nameservers from this repository.
5. Configure S3-compatible or Cloudflare R2 storage only if uploaded media must be served.
6. Revisit `cron-parser` when BullMQ 5 can take a patched parser or when a BullMQ 6 upgrade is explicitly approved.
7. Keep `ENABLE_FINANCIAL_FEATURES=false` and `PGP_REGISTRATION_ENABLED=false` until independent review.
