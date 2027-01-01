# Staging Deploy Dry-Run + Operator Checklist — Skycoin4444

Status: **dry-run only. Nothing is deployed, no host signed up, no money
spent.** Staging = Ethereum Sepolia testnet + simulated credits, labeled
TESTNET/SIMULATION. Production, payments, custody, minting and mainnet stay
gated on Skyler + legal counsel + security audit/pentest.

## Config examples (no secrets, ever)

Templates: `.env.staging.example`, `.env.railway.staging.example`.
Copy values into the host secret store; never commit filled secrets.
Required staging values:

| Name | Value |
|---|---|
| `SKY_ENVIRONMENT` | `staging-testnet` |
| `NODE_ENV` | `production` (staging runs the production build) |
| `CHAIN_ID` | `11155111` (Sepolia only) |
| `PUBLIC_TESTNET_LABEL` | `true` |
| `ENABLE_FINANCIAL_FEATURES` / `ENABLE_PAYMENTS` / `ENABLE_CUSTODY` / `ENABLE_MINTING` / `ENABLE_MAINNET` | unset or `false` |
| `JWT_SECRET` | host secret store, at least 48 chars |
| `DATABASE_URL` | staging-only MySQL, host secret store |
| `WAVE1_PERSISTENCE` | leave unset (in-memory) until manual migration verified |
| `CSP_CONNECT_ORIGINS` | optional exact named origins only, e.g. `https://forge.example.com,wss://realtime.example.com` |
| `SENTRY_DSN` / `VITE_SENTRY_DSN` | optional; ingest origin auto-added to CSP |
| `TRUST_PROXY` | `1` only behind a known reverse proxy |

CSP `connect-src` is tightened: `'self'` (tRPC + same-host WebSocket),
Sentry ingest origin when configured, plus exact named origins from
`CSP_CONNECT_ORIGINS`. Wildcards, bare `https:`/`wss:`/`ws:`, paths,
credentials and `http:` entries are dropped, never widened. If a browser
feature needs a new external origin (maps/forge, Sepolia RPC read), add that
exact origin here and re-check; do not restore broad schemes.

## Dry-run (no deploy, no spending)

Run against a candidate env file locally or in CI. This validates shape
only; it does not create resources or prove a live staging environment.

1. Fill a throwaway copy of `.env.staging.example` with placeholder values
   of the right shape (JWT placeholder at least 48 chars). No real secrets.
2. Confirm every required name above is present and dangerous flags are off.
3. Confirm `CSP_CONNECT_ORIGINS` entries are exact origins you intend.
4. Build and boot the production build locally if available, then check:
   `GET /api/live`, `GET /api/ready`, `GET /healthz`,
   `GET /api/staging-readiness` (503 with named blockers is expected until
   a real staging database/backup evidence exist; secret values must never
   appear in the response).
5. Record blockers verbatim. A green dry-run means "ready for Skyler's
   deploy decision" only — it never authorizes production or mainnet.

## Operator checklist (Skyler approves each step)

Before any paid resource:
- [ ] Hosting chosen (VPS / PaaS / cloud / static demo only)
- [ ] Domain chosen, reads testnet (e.g. `testnet.<domain>`)
- [ ] Monthly budget cap + billing alert set before sign-up
- [ ] Public demo Share link published or kept private (Skyler's call)

Staging bring-up:
- [ ] Staging-only host + staging-only MySQL created; no production data
- [ ] Secrets set in host secret store only; nothing secret in git
- [ ] Migrations run; `drizzle/manual/0058_wave1_persistence.sql` hand-applied
      and verified before `WAVE1_PERSISTENCE=drizzle` +
      `WAVE1_MIGRATION_VERIFIED=true` (auto-apply broke CI in #273)
- [ ] Health endpoints green; `/api/staging-readiness` has no blockers
- [ ] TESTNET/SIMULATION labels visible on every public surface
- [ ] Backup taken, restored to scratch DB, row counts + checksum verified,
      evidence recorded (max age 30 days), scratch DB deleted
- [ ] Rollback rehearsed; agent kill switch verified
- [ ] Alerts wired: liveness/readiness, staging-readiness blockers, Sentry,
      auth rate-limit spike, backup age

Before any real-money or mainnet surface (separate gate, not staging):
- [ ] Legal counsel review complete
- [ ] Security audit + pentest complete, findings fixed
- [ ] Custody/accounting decisions made and documented
- [ ] Skyler explicit approval for that surface

## Blockers today

Hosting/domain/budget undecided · no staging environment exists · Wave1
persistence in-memory until staging migration verified · no staging backup
drill evidence · legal/audit not engaged.
