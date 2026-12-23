# SKYCOIN4444 — Sprint 51: Domain, Caddy automatic HTTPS, and production deployment readiness

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` after the Sprint 50 visual-polish commit. Financial features and PGP registration stayed disabled. No public deploy and no live DNS change were made.

## Goal
Prepare a clean production path for the confirmed IONOS domains while keeping the repository tested and ready until the operator says go live.

Confirmed host plan:

- Canonical site: `https://skycoin4444.com`
- `www.skycoin4444.com` → `301` `https://skycoin4444.com`
- `skycoin4444.net`, `skycoin4444.info`, `skycoin4444.store`, and their `www` hosts → `301` `https://skycoin4444.com`
- Staging: `staging.skycoin4444.com`

## Production deployment configuration
- `Dockerfile` now copies the pnpm patch, installs from the frozen lockfile, builds, then installs production dependencies only. The runtime stays non-root (`appuser`) and has a `/api/health` `HEALTHCHECK`.
- The production server bundle no longer imports Vite. Development still loads Vite through a dynamic import.
- `docker-compose.prod.yml` runs MariaDB, Redis, a one-shot migrate job, the app, and Caddy. Only Caddy publishes `80` and `443`. The app stays on the internal network at port 3000 with `TRUST_PROXY=1`.
- `deploy/caddy/Caddyfile` terminates automatic HTTPS, sets HSTS and security headers, reverse-proxies the apex host, and 301-redirects `www` plus the `.net` / `.info` / `.store` aliases.
- `deploy/caddy/Caddyfile.staging` serves only `staging.skycoin4444.com`.
- Managed-host templates: `railway.toml`, `render.yaml`, and `fly.toml`. They use `PORT`, `DATABASE_URL`, `REDIS_URL`, `PUBLIC_URL`, and `CANONICAL_ORIGIN`.
- `.env.example`, `.env.production.example`, and `.env.staging.example` document the dual path. Filled production and staging env files stay gitignored.

## Canonical domain, OAuth, CORS, and legacy cleanup
- `PUBLIC_URL` / `CANONICAL_ORIGIN` now drive the CORS allowlist, alias-host 301s, secure cookies on the canonical HTTPS host, and OAuth callback validation.
- The client login URL uses `VITE_PUBLIC_URL` when that build-time origin is set.
- Production listens on the exact `PORT` at `0.0.0.0`. Development still falls back to the next free port.
- `deploy.sh` no longer commits, pushes, or calls `api.manus.im`. It points at `GO_LIVE_RUNBOOK.md` and exits non-zero.
- Manus OAuth and Forge provider URLs remain, because those are external service endpoints rather than the public site origin.

## Go-live runbook
`GO_LIVE_RUNBOOK.md` covers:

- IONOS direct DNS and forwarding caveats
- Cloudflare nameserver swap, `A`/`CNAME` records, alias Redirect Rules, and SSL `Full (strict)`
- Staging verification on `staging.skycoin4444.com`
- Secret rotation
- MySQL migration and encrypted off-host backups
- Cutover and rollback

## Verification
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 2135/2135 |
| `pnpm test:static` | 182/182 with the live server |
| `pnpm release:gate:test` | 118/118 |
| `pnpm build` | pass; production bundle does not import Vite |
| Live HTTP security / Sprint 49 E2E | pass against `http://127.0.0.1:3000` |
| Caddyfile syntax | `caddy validate` passed for production and staging configs |
| CORS / OAuth live checks | localhost origin allowed; foreign `OPTIONS` returned 403; invalid OAuth state returned 400 |
| `pnpm db:verify` | pass, 168 schema tables present, 175 live tables |
| `pnpm audit` | 4 moderate, 0 critical/high/low |

`/api/health` remained ok, database healthy, `financialFeaturesEnabled=false`, and `pgpRegistrationEnabled=false`. The local production server now listens on `0.0.0.0:3000`.

Docker is not installed in this environment, so the production image and Compose stack were validated by static tests and Caddy syntax checks rather than a live container boot.

## Limitations
- Live DNS, public certificates, and a public deploy were intentionally not performed.
- Staging has not been exercised on `staging.skycoin4444.com`.
- Independent security review, monitoring, and operator-hosted MySQL remain open.
- Four moderate upstream advisories remain in `stream-json` and `cron-parser`.
- OAuth portal variables are still operator-supplied.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 52 readiness
Sprint 52 can proceed after the operator reviews this deployment path. The repository is ready for a later go-live, but Sprint 52 should still wait for an explicit go-live decision before any DNS or public host change. Useful next work that does not require going live:

1. Operator-hosted staging using `Caddyfile.staging` and `.env.staging`.
2. Secret rotation and encrypted backup drills on that staging host.
3. Remaining moderate dependency advisories, monitoring, and independent review.
4. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled.
