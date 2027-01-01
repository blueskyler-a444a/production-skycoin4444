# Testnet Staging Runbook — Skycoin4444

Status: **plan + executable checks only. Nothing is deployed.** Staging is
Ethereum Sepolia testnet + simulated credits, clearly labeled
TESTNET/SIMULATION. No production, payments, payouts, custody, minting,
mainnet, gambling, pumping, or fake engagement.

Code: `shared/staging-readiness.ts` (+ tests), endpoint
`GET /api/staging-readiness`. Related: `docs/TESTNET_STAGING_PLAN.md`,
`docs/STAGING_WAVE1_PERSISTENCE.md`.

## Decisions only Skyler can make (exact list)

| # | Decision | Options | Blocks |
|---|---|---|---|
| 1 | Hosting | Single VPS (cheapest, own patching/backups) · PaaS Railway/Render/Fly class (fastest, usage pricing) · Cloud AWS/GCP/Azure class (production path) · Static demo only | any staging deploy |
| 2 | Domain | Subdomain of a domain you own (must read testnet, e.g. `testnet.<domain>`) · register new · host free subdomain first | HTTPS, cookies, public link |
| 3 | Budget | Monthly cap + billing-alert threshold, set **before** any paid resource exists | signing up for any paid host |
| 4 | Public demo link | Publish demo Space via Share link and send Muse the URL, or keep private | public test-link announcement |
| 5 | Legal + audit timing | Before any real-money/mainnet surface (required); earlier during staging optional | payments, custody, minting, mainnet |

No sign-ups, spending, or deploys happen until 1–3 are answered.

## Health / readiness endpoints (already in server)

- `GET /api/live` — liveness only.
- `GET /api/ready` — 503 while shutting down or database unavailable/degraded.
- `GET /healthz` — shutdown, database, migrations applied, financial-features flag.
- `GET /api/health` — database latency, memory, storage configured; explicitly
  does not certify production readiness.
- `GET /api/staging-readiness` — **new.** Validates staging config by
  name/presence only (never secret values): `SKY_ENVIRONMENT=staging-testnet`,
  Sepolia chain id 11155111, dangerous flags off
  (`ENABLE_FINANCIAL_FEATURES/PAYMENTS/CUSTODY/MINTING/MAINNET`),
  required secret names present, `JWT_SECRET` ≥ 48 chars,
  `PUBLIC_TESTNET_LABEL=true`, Wave1 persistence consistency, rate-limit
  ceilings. 200 = `ready_for_skyler_deploy_decision`, 503 = blockers listed.
  Passing never authorizes production/mainnet.

## Observability hooks

Structured JSON logs with secret redaction (`server/_core/structured-log.ts`),
Sentry server+client when DSN configured, admin-only `/api/metrics`.
Alert on: `/api/live` non-200 2m · `/api/ready`/`/healthz` 503 2m ·
any `/api/staging-readiness` blocker after deploy · new Sentry issue ·
auth rate-limit spike · no successful backup in 24h or drill evidence >30d.
`stagingEvent()` builds redacted events safe to log.

## Security headers / rate limits review

Present today: Helmet CSP (same-origin scripts + build hashes, frame-ancestors
'none', object-src 'none'), HSTS in production, Referrer-Policy,
Permissions-Policy (camera/mic/geolocation off), CSRF origin guard, CORS
allowlist, canonical host redirect. Rate limiters (MySQL store): global
1000/15m, auth 30/15m, upload 20/1m, API 300/1m; health probes exempt.
`TRUST_PROXY=1` only behind a known reverse proxy.

CSP `connect-src` is tightened (`server/_core/runtime-config.ts`): `'self'`
(tRPC + same-host WebSocket), Sentry ingest origin when configured, plus
exact named origins from `CSP_CONNECT_ORIGINS`. Wildcards and bare
`https:`/`wss:`/`ws:` are dropped. `auditSecurityHeaders()` /
`auditRateLimits()` encode these checks in tests. Dry-run + operator
checklist: `docs/STAGING_DRY_RUN_OPERATOR_CHECKLIST.md`.

## Backup / restore drill (simulation-safe)

Scripts already exist: `pnpm db:backup`, `pnpm db:backup-drill`,
`pnpm db:encrypted-backup-drill`, `pnpm db:verify`. Drill against **staging
only**, never production data:

1. Staging-only backup.
2. Restore into a scratch MySQL database with a different name.
3. Verify row counts (ledger/users/entitlements) + migration table.
4. Verify checksum; backup encrypted at rest.
5. Record evidence: date, restoredToScratch, rowCountsVerified,
   checksumVerified, encrypted (`validateBackupDrill`, max age 30 days).
6. Delete scratch database; keep evidence, not data.

## Deploy sequence (once Skyler decides 1–3)

1. Create staging host + staging-only MySQL; set billing alert first.
2. Set secrets in host secret store (names in `REQUIRED_STAGING_SECRET_NAMES`
   + `SKY_ENVIRONMENT`, `CHAIN_ID=11155111`, `PUBLIC_TESTNET_LABEL=true`);
   dangerous flags stay unset/false.
3. Deploy manually (Skyler approves each staging deploy); run migrations.
4. Hand-apply `drizzle/manual/0058_wave1_persistence.sql` in staging, verify,
   only then set `WAVE1_PERSISTENCE=drizzle` + `WAVE1_MIGRATION_VERIFIED=true`
   (auto-apply broke CI in #273 — do not journal it blindly).
5. Check `/api/live`, `/api/ready`, `/healthz`, `/api/staging-readiness` green.
6. Backup/restore drill; record evidence.
7. Rollback rehearsal: previous artifact deployable, agent kill switch verified.
8. Only then share the public testnet link, TESTNET/SIMULATION labels visible.

## Blockers today

Hosting/domain/budget undecided · no staging environment exists · Wave1
persistence in-memory until staging migration verified · backup drill has no
staging evidence yet · CSP connect-src tightening · legal counsel and
security audit/pentest not engaged (required before money/mainnet).
