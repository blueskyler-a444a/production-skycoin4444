# Skycoin4444 Testnet Staging Plan

Status: **plan + scaffolding only. Nothing is deployed.** No production
database, no payments/payouts, no wallet custody, no token
minting/transfers, no mainnet. Staging, when Skyler approves it, is
Ethereum **Sepolia testnet + simulated credits**, labeled TESTNET /
SIMULATION everywhere a user can see it.

Stacking: this branch stacks on `muse/sky-gaming-frontier-live-depth`
(PR #269), which stacks on PR #268, which stacks on PR #267. Merge
order: #267 -> #268 -> #269 -> this PR. Skyler reviews and merges;
nothing auto-merges.

Machine-readable guardrails live in `shared/testnet-staging.ts`
(`validateStagingConfig` fails closed on mainnet chain id, real-money,
payments, custody, or minting flags, missing secret names, or a missing
public testnet label), with tests in `shared/testnet-staging.test.ts`.

## 1. Environments

| Environment | Purpose | Data | Chain / credits | Deploy |
|---|---|---|---|---|
| local | Dev, mock/deterministic mode, no LLM keys required | Seeded fixtures only; never copy staging/prod data down | none or Sepolia read-only; simulated | developer |
| CI | Typecheck, lint, unit/static, DB-backed suite on ephemeral MySQL | Ephemeral, destroyed after run | mocked; simulated | automatic on PR; merge is Skyler's |
| staging-testnet | Public test site, persistent test accounts | Staging-only MySQL, synthetic users, resettable | Sepolia only (SKY444T, faucet); simulated credits, no cash-out | Skyler approves hosting, domain, each deploy; manual promotion |
| production-gated | Real users/value | Production DB, backups/PITR, access logs | mainnet + real money only after audit + legal + Skyler's written go-ahead | Skyler only, rollback rehearsed |

Promotion path: PR -> CI green -> merge (Skyler) -> staging deploy
(manual) -> staging verification -> production gate review. No
auto-deploy to production, ever.

## 2. Hosting options (comparison only — no sign-ups, no spending)

- **Single VPS** (Hetzner/DigitalOcean class): cheapest staging, app +
  MySQL + reverse proxy on one box. You own patching, backups, TLS,
  monitoring; single point of failure. Low fixed monthly cost.
- **PaaS** (Railway/Render/Fly.io class): fastest staging, git deploys,
  managed DB add-on, preview environments, TLS included. Watch usage
  pricing, MySQL limits, websocket/SkyLive support. Low-to-medium,
  usage-based.
- **Cloud** (AWS/GCP/Azure class): the production path — managed MySQL,
  CDN, object storage, observability. Most complex; billing alerts and
  budgets must exist before any resource does. Medium, scales with use.
- **Static demo host** (current Space / static export): public test site
  for the demo only, zero backend risk, no persistent accounts, keep
  SIMULATION labeling. Free-to-low.

Recommendation for first staging: PaaS or single VPS, decided by Skyler
with a monthly budget cap set first. SkyLive media/streaming infra is a
later, separate decision (object storage + CDN + transcoding costs).

## 3. Domain / DNS checklist

- [ ] Skyler picks and registers the domain (registrar account in his name, 2FA on)
- [ ] Separate subdomains: `staging.` (testnet), later `app.`/`www.` (production)
- [ ] DNS records documented in repo (A/AAAA/CNAME), TTLs noted
- [ ] HTTPS via managed certs or Let's Encrypt; HSTS after verification
- [ ] Email records (SPF/DKIM/DMARC) before any sending; no sending from staging by default
- [ ] Registrar/DNS access list: Skyler + break-glass only
- [ ] Staging shows TESTNET banner; `robots` noindex until Skyler says otherwise

## 4. Database persistence design

Today paper/agent/shop/gaming/live state is process-local in the stacked
PRs. Staging requires MySQL persistence (extend the existing schema and
migration chain; never fork it):

- **paper-trading**: `paper_portfolios`, `paper_orders`, `paper_fills`,
  `paper_audit_log` — append-only audit, idempotency keys, simulated only.
- **agents**: `agent_runs`, `agent_audit_log`, `agent_approvals`,
  `agent_budgets` — autonomy caps enforced transactionally, kill-switch row.
- **shop**: `catalog_items`, `carts`, `orders`, `order_lines`,
  `entitlements`, `credit_ledger` — all-or-nothing checkout in one
  transaction; ledger is source of truth; simulated credits.
- **gaming**: `game_matches`, `ratings`, `season_points`,
  `collectible_drops`, `fair_play_flags` — Elo, provenance hash per
  drop, anti-cheat to human review.
- **sky-live**: `streams`, `stream_chat`, `polls`, `clips`,
  `stream_health` — metadata only in DB; media in object storage later;
  no stream keys stored in plaintext.
- **identity/social/school/charity**: existing tables extended;
  charity ledger public-read.

Rules: migrations backward-compatible (expand now, contract later);
staging DB is disposable/resettable with seed data; no production data
in staging; backups taken and a restore drill passes before public link.

## 5. Auth, sessions, secrets

- Existing PGP identity + passkey/social-recovery design stays; staging
  uses staging-only accounts (no credential reuse from anywhere).
- Sessions: httpOnly, Secure, SameSite cookies; short-lived access +
  rotating refresh; server-side revocation list.
- Secrets live in the host's secret manager / env config — never in
  git, docs, logs, or chat. Required staging secret **names**:
  `DATABASE_URL`, `JWT_SECRET`, `SESSION_SECRET`, `SEPOLIA_RPC_URL`
  (plus later, only when approved: LLM keys with budget caps).
- Separate secrets per environment; rotate on any suspected exposure;
  least-privilege DB user for the app (no DDL at runtime).
- Admin/operator access: named accounts, 2FA, audit-logged.

## 6. Chain and credits rules

- Sepolia testnet only in staging (chain id 11155111); config validation
  rejects mainnet. SKY444T has no real value; faucet-funded.
- Simulated credits only; never presented as real money; no cash-out,
  no payouts, no custody, no minting/transfers from the platform.
- Paper trading and prediction markets stay paper/calibration tools.

## 7. Observability, logging, monitoring, backups

- Structured logs (no secrets/PII), request ids, agent audit trail.
- Health endpoint + uptime check; error tracking; basic metrics
  (latency, error rate, DB connections, queue depth).
- Alerts to Skyler for: site down, error spike, DB disk/backup failure,
  agent kill-switch activation, budget threshold.
- Automated DB backups with retention; **restore drill on staging**
  before launch and quarterly after.
- Status page / incident message template; honest labels during incidents.

## 8. CI gates

Required green before merge: typecheck, lint, shared vitest, static
suite, DB-backed suite (ephemeral MySQL + test JWT secret in CI only).
Add as staging approaches: dependency audit, secret scanning, e2e smoke
of signature journeys (HOPE, SkyChat, SkySchool, shop checkout),
migration check on empty + seeded DB. Branch protection on `main`:
PR required, checks required, Skyler approves merges.

## 9. Security review / pentest gates

Before any real-money surface: threat model, dependency + secret scan,
auth/session review, rate limiting and abuse controls, file-upload and
SkyLive stream-key review, kids/family safety review, independent
pentest, findings triaged (critical/high fixed or explicitly accepted
by Skyler in writing). Agent autonomy caps and kill switches verified
in staging drills.

## 10. Legal gates

Counsel review before: payments/payouts, token/mainnet, custody,
charity fundraising, kids' data, privacy policy/terms, creator revenue
share, prediction-market framing. This plan is not legal advice.
Investor surfaces remain transparency-only: no valuation, returns, or
price promises.

## 11. Launch checklist (staging)

- [ ] PRs merged in order; CI green on main
- [ ] Hosting + budget cap approved by Skyler; billing alerts on
- [ ] Domain/DNS/HTTPS per section 3; TESTNET banner + noindex
- [ ] Staging DB migrated + seeded; backup + restore drill passed
- [ ] Secrets set in host secret manager; none in git/logs
- [ ] `validateStagingConfig` passes for the deployed config
- [ ] Health checks, logging, alerts verified with a test incident
- [ ] Rollback rehearsed (previous artifact + flags + kill switch)
- [ ] Support/feedback channel ready; known-issues list published
- [ ] Skyler approves the public staging link before sharing

## 12. Rollback

Previous known-good artifact kept deployable; backward-compatible
migrations; feature flags disable new surfaces without a deploy; agent
global kill switch verified before every staging deploy; rollback drill
before first public link; honest status messaging during incidents.

## 13. Cost categories (budget before spending)

Hosting compute; managed MySQL + backup/storage; domain/DNS; object
storage + CDN (later, SkyLive/media); observability/log retention;
email/push (later, consent-controlled); LLM usage (budget-capped);
security review/pentest (one-time, pre-money); legal counsel
(pre-payments/token/kids/charity). Set a monthly staging cap and
billing alerts before creating any resource.

## 14. Definition of done per phase

0. **Merge + CI**: #267 -> #268 -> #269 -> this PR merged by Skyler;
   all suites green in CI including DB-backed.
1. **Persistence**: paper/agent/shop/gaming/live state in MySQL;
   migrations + integration tests; restart loses nothing.
2. **Staging deploy**: HTTPS testnet site, persistent test accounts,
   labels, health checks, restore drill, rollback rehearsed.
3. **Hardening**: security review + pentest; critical/high resolved or
   accepted in writing; abuse controls live.
4. **Legal + money design**: written counsel guidance; payments/custody
   design reviewed; surfaces stay off until then.
5. **Production**: waved launch, SLOs, on-call, incident/rollback
   runbooks, status page — only on Skyler's explicit written go-ahead.

Honest status today: plan and guardrails in this PR; demo is simulation;
repo logic is in stacked unmerged PRs; nothing deployed; implemented,
tested, deployed, and operational remain different things.
