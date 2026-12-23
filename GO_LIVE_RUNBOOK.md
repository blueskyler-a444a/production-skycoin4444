# SKYCOIN4444 go-live runbook

This runbook prepares `skycoin4444.com` for production. It does **not** authorize a public deploy. Do not change live DNS, issue public certificates, or point traffic at a host until the operator explicitly says go live.

Keep these safety gates closed for the entire cutover:

- `ENABLE_FINANCIAL_FEATURES=false`
- `PGP_REGISTRATION_ENABLED=false`

## Domain plan

| Host | Intended behavior |
| --- | --- |
| `skycoin4444.com` | Canonical HTTPS site |
| `www.skycoin4444.com` | `301` to `https://skycoin4444.com{uri}` |
| `skycoin4444.net` and `www.skycoin4444.net` | `301` to `https://skycoin4444.com{uri}` |
| `skycoin4444.info` and `www.skycoin4444.info` | `301` to `https://skycoin4444.com{uri}` |
| `skycoin4444.store` and `www.skycoin4444.store` | `301` to `https://skycoin4444.com{uri}` |
| `staging.skycoin4444.com` | Staging HTTPS site, separate from production |

Caddy terminates TLS, sets HSTS and security headers, and reverse-proxies the Node app on port 3000. The app also redirects the alias hosts above when `CANONICAL_ORIGIN=https://skycoin4444.com`.

Replace every placeholder before use:

- `<VPS_PUBLIC_IPV4>`
- `<VPS_PUBLIC_IPV6>` if the host has IPv6
- `<STAGING_PUBLIC_IPV4>`
- `<STAGING_PUBLIC_IPV6>` if used

## Path A: VPS + Docker Compose + Caddy

1. Provision a VPS with Docker Engine and the Compose plugin. Open inbound `80/tcp` and `443/tcp` only. Do not publish `3000`, `3306`, or `6379`.
2. Copy the repository to the host.
3. Create secrets from the templates. Never commit the filled files.

```bash
cp .env.production.example .env.production
cp .env.staging.example .env.staging
# edit both files: JWT_SECRET, DB_PASSWORD, DB_ROOT_PASSWORD, CADDY_ACME_EMAIL. Login is PGP signed-challenge only.
```

4. Build and start **staging first**:

```bash
docker compose --env-file .env.staging -f docker-compose.prod.yml up -d --build
```

`.env.staging` sets `CADDYFILE=Caddyfile.staging`, `PUBLIC_URL=https://staging.skycoin4444.com`, and `CANONICAL_ORIGIN=https://staging.skycoin4444.com`.

5. After staging sign-off, start production on the production host or after swapping the env file and Caddyfile:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

Compose interpolates `DB_PASSWORD`, `PUBLIC_URL`, and `CADDYFILE` from `--env-file`. The app container also loads that file through `env_file`.

6. Confirm local container health **before** any DNS change:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml ps
curl -fsS http://127.0.0.1/api/health
```

Caddy will not obtain public certificates until DNS points at the host and ports 80/443 are reachable.

## Path B: Railway, Render, or Fly.io

Use the same Dockerfile. These hosts terminate TLS themselves, so Caddy is optional.

Required runtime variables:

- `PORT` — Railway staging is pinned to `3000`
- `DATABASE_URL` — on Railway staging this should be `${{MySQL.MYSQL_URL}}`
- `JWT_SECRET` with at least 48 characters
- `PUBLIC_URL` and `CANONICAL_ORIGIN`
- `TRUST_PROXY=1`
- `ENABLE_FINANCIAL_FEATURES=false`
- `PGP_REGISTRATION_ENABLED=false`
- Railway may also carry `ENABLE_PGP_REGISTRATION=false`; keep both false
- `REDIS_URL` is optional until a Redis plugin exists
- `VITE_APP_ID`, `VITE_OAUTH_PORTAL_URL`, `OAUTH_SERVER_URL` before sign-in is exercised
- Optional object storage, set together or leave all unset:
  - `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
  - `S3_ENDPOINT` and `S3_FORCE_PATH_STYLE=true` for Cloudflare R2 or other path-style S3 APIs
  - R2 aliases: `R2_BUCKET`, `R2_REGION`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ENDPOINT`
  - Forge fallback: `BUILT_IN_FORGE_API_URL`, `BUILT_IN_FORGE_API_KEY`

Templates in this repository:

- `railway.toml`
- `render.yaml`
- `fly.toml`
- `.env.railway.staging.example`

This repository does not deploy Railway, change DNS, or promote commits. Keep financial features and PGP registration disabled.

## Railway source and current deploy

A GitHub mirror and an initial `RAILWAY_TOKEN` are no longer blockers for the first staging deploy. Read-only Railway inspection on 2026-12-23 found:

- Staging project `skycoin4444`, service `skycoin4444-web`, connected to `blueskyler-a444a/production-skycoin4444@main`
- Staging domains `https://staging.skycoin4444.com` and `https://skycoin4444-web-staging.up.railway.app`
- Production project `skycoin4444-production`, service `skycoin4444-web`, connected to the same GitHub `main`
- Production domains `https://skycoin4444-web-production.up.railway.app` and the attached custom host `skycoin4444.com`
- Both web services last deployed commit `67e1548` (`Add supplier product workflow tests to release gate`)

Newer hardening sprints on this branch are not on `main` until the operator promotes them. This sprint does not push, deploy, or change DNS.

Remaining operator steps:

1. Promote approved newer sprints to `blueskyler-a444a/production-skycoin4444@main` when ready.
2. Complete the IONOS → Cloudflare nameserver switch for `skycoin4444.com`.
3. Configure external uptime monitoring for `/api/live` and `/api/ready`.
4. Configure S3-compatible or Cloudflare R2 media storage if uploaded media must be served.

Historical fallback only, if a future Railway service has no GitHub source: attach `blueskyler-a444a/production-skycoin4444`, or run `railway up` with `RAILWAY_TOKEN` stored only in the operator environment. Do not commit the token.

## Railway staging first boot

This repository does not deploy Railway. Staging and production web services are already connected to GitHub `main` and currently run commit `67e1548`. Use this sequence after the operator promotes a newer approved commit.

MySQL 9 notes:

- Keep Drizzle on the `mysql` dialect and `mysql2`. Both support MySQL 9 and `caching_sha2_password`.
- Prefer the private `MYSQL_URL` / `DATABASE_URL` on the Railway private network.
- Journaled migrations through `0014_supplier_product_submissions` use InnoDB-compatible `utf8mb4` tables, JSON columns, and `timestamp` defaults.
- The production image does not include `drizzle-kit`. Copy `drizzle/` into the image and run `node dist/migrate.js`.

First boot:

1. Generate `JWT_SECRET` with `bash scripts/generate-secret.sh`. Store it only in Railway variables.
2. Set `DATABASE_URL=${{MySQL.MYSQL_URL}}`, `PORT=3000`, `TRUST_PROXY=1`, `PUBLIC_URL=https://staging.skycoin4444.com`, `CANONICAL_ORIGIN=https://staging.skycoin4444.com`, `ENABLE_FINANCIAL_FEATURES=false`, `PGP_REGISTRATION_ENABLED=false`, and `ENABLE_PGP_REGISTRATION=false`.
3. Confirm `railway.toml` uses the Dockerfile builder, `/api/ready`, and `ON_FAILURE` restarts.
4. After the first deploy, run a one-shot migrate against the staging database:

```bash
node dist/migrate.js
```

5. Verify schema from a machine that can reach the database:

```bash
pnpm db:verify
```

6. Confirm `/api/ready` returns `ready` and `/api/health` reports the database healthy.

Rollback:

1. Redeploy the previous known-good Railway image. Do not change production DNS.
2. If the schema is bad, stop the web service, restore the latest encrypted dump onto a clean MySQL database, then start the previous image.
3. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled during rollback.

## Railway Staging Verification Checklist

Run these against the already connected staging host after the operator promotes a newer approved commit. This sprint does not perform a deploy, push, or DNS change.

- [ ] `GET /api/live` returns `live`
- [ ] `GET /api/ready` returns `ready`
- [ ] `GET /api/health` returns `status: ok`, `financialFeaturesEnabled: false`, and `pgpRegistrationEnabled: false`
- [ ] Response headers include the production CSP, `X-Content-Type-Options: nosniff`, and HSTS on HTTPS
- [ ] Sign-in cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` on `https://staging.skycoin4444.com`
- [ ] Anonymous `/explore`, `/social`, `/wallet`, `/about`, `/system-status`, `/mining`, `/school`, `/language-partners`, `/webhooks`, `/retention`, `/governance-wizard`, `/create/drop`, `/creator`, `/free-will`, `/global-ops`, `/power-tools`, `/referrals`, `/compliance-center`, `/arcade`, `/leaderboard`, `/analytics`, and `/trust-system` return 200
- [ ] `/mining` shows **Rewards disabled** and does not publish earned SKY444 figures
- [ ] `/school` shows curriculum outlines and does not publish student counts, certificates, or SKY444 lesson rewards
- [ ] `/privacy` and `/ghost-mode` stay unpublished and do not claim invisibility, fingerprint masking, or invented privacy scores
- [ ] `/retention`, `/governance-wizard`, and `/create/drop` stay unpublished and do not invent SKY444 stakes, streak payouts, or launched drops
- [ ] `/2fa`, `/ai-market-agents`, `/blockchain-custody`, and `/tournament-bracket` stay unpublished and do not invent authenticator secrets, market signals, custody broadcasts, or SKY444 prize pools
- [ ] `/free-will`, `/global-ops`, `/power-tools`, `/referrals`, `/compliance-center`, `/arcade`, and `/citizen-passport` stay unpublished or disabled and do not invent governance scores, token capabilities, feature-flag toggles, referral bonuses, regulated KYC, prize payouts, or staking rewards
- [ ] `/analytics`, `/trust-system`, `/behavioral-intelligence`, and `/product-brain` stay unpublished and do not invent latency, trust scores, cohort sizes, or playbook effectiveness
- [ ] `/wallet` shows the market-data notice; non-market pages do not
- [ ] PGP registration and Stripe webhook remain 503
- [ ] `node scripts/check-prod-env.mjs --from-env --railway-staging` passes against the Railway variables
- [ ] External monitors probe `/api/live` and `/api/ready` using `deploy/monitoring/`

## IONOS DNS

Leave the current live records unchanged until go-live day.

### Direct DNS on IONOS nameservers

Create or update these records only during cutover.

**`skycoin4444.com`**

| Type | Host | Value |
| --- | --- | --- |
| A | `@` | `<VPS_PUBLIC_IPV4>` |
| AAAA | `@` | `<VPS_PUBLIC_IPV6>` if available |
| A | `www` | `<VPS_PUBLIC_IPV4>` |
| AAAA | `www` | `<VPS_PUBLIC_IPV6>` if available |
| A | `staging` | `<STAGING_PUBLIC_IPV4>` |
| AAAA | `staging` | `<STAGING_PUBLIC_IPV6>` if available |

A `CNAME` from `www` to `skycoin4444.com` is also acceptable. Caddy still issues the `www` certificate and returns the 301.

**Alias domains `skycoin4444.net`, `skycoin4444.info`, `skycoin4444.store`**

Preferred: point each apex and `www` at the same VPS with `A`/`AAAA` records so Caddy can terminate TLS and preserve the path in the 301.

| Type | Host | Value |
| --- | --- | --- |
| A | `@` | `<VPS_PUBLIC_IPV4>` |
| AAAA | `@` | `<VPS_PUBLIC_IPV6>` if available |
| A | `www` | `<VPS_PUBLIC_IPV4>` |
| AAAA | `www` | `<VPS_PUBLIC_IPV6>` if available |

IONOS domain forwarding is a fallback only. Use permanent/`301` forwarding to `https://skycoin4444.com` if you cannot host those zones on the VPS. Confirm that forwarding preserves the request path; many registrar forwarders send every path to `/`. Caddy redirects are the path-preserving option.

Do not enable IONOS forwarding **and** A records for the same host.

### TTL

Lower TTL to 300 seconds at least one day before cutover. Raise it again after the new records have been stable.

## Cloudflare (recommended)

1. Add `skycoin4444.com`, `skycoin4444.net`, `skycoin4444.info`, and `skycoin4444.store` as Cloudflare zones. Do not change IONOS nameservers yet.
2. In each Cloudflare zone, create:

**`skycoin4444.com`**

| Type | Name | Content | Proxy |
| --- | --- | --- | --- |
| A | `@` | `<VPS_PUBLIC_IPV4>` | DNS only until Caddy certificates issue |
| AAAA | `@` | `<VPS_PUBLIC_IPV6>` if available | DNS only until certificates issue |
| A | `www` | `<VPS_PUBLIC_IPV4>` | DNS only until certificates issue |
| A | `staging` | `<STAGING_PUBLIC_IPV4>` | DNS only until certificates issue |

3. SSL/TLS mode: **Full (strict)** after the origin presents a valid Caddy certificate. Do not use Flexible.
4. After certificates exist, the records may be proxied. Keep Full (strict).
5. For `.net`, `.info`, and `.store`, either:
   - point `A`/`AAAA` at the VPS and let Caddy 301, or
   - create a Cloudflare Redirect Rule on each alias zone:
     - If hostname equals `skycoin4444.net` or `www.skycoin4444.net` (repeat for `.info` and `.store`)
     - Then dynamic redirect to `concat("https://skycoin4444.com", http.request.uri.path)`
     - Status code `301`, preserve query string
6. Only after staging is verified, replace the IONOS nameservers with the Cloudflare nameservers for each zone.

This repository does not perform the nameserver swap.

## Staging verification

Do this on `https://staging.skycoin4444.com` before any production DNS change.

1. `GET /api/live` returns `live`, `GET /api/ready` returns `ready`, and `GET /api/health` returns `status: ok`, `financialFeaturesEnabled: false`, and `pgpRegistrationEnabled: false`.
2. Browser loads `/`, `/explore`, `/social`, `/system-status`, `/mining`, `/messages`, `/language-partners`, and `/webhooks` with no mixed content. `/mining` keeps rewards disabled.
3. Response headers include HSTS, `X-Content-Type-Options: nosniff`, and the production CSP.
4. `www` is not required on staging. Confirm `http://staging.skycoin4444.com` upgrades to HTTPS.
5. Legacy OAuth and password login routes, including `https://staging.skycoin4444.com/api/oauth/callback`, return HTTP 410 and name PGP signed-challenge as the login method.
6. A successful PGP verify sets a host-only `Secure` session cookie. Public registration stays disabled.
7. Admin endpoints `/api/metrics` and `/api/cache-stats` return 401 when signed out.
8. PGP registration and Stripe webhook remain 503.
9. Run `pnpm db:verify` against the staging database.
10. Take and restore an encrypted backup (below).

## Secret rotation checklist

Rotate every secret that ever appeared in the original archive, chat, or an untracked laptop file. Generate replacements with `bash scripts/generate-secret.sh`. Never commit the output.

Zero-downtime order:

1. Create the new database password in MariaDB while the old password still works, or schedule a short maintenance window if the engine cannot keep two passwords.
2. Update `DATABASE_URL`, `DB_PASSWORD`, and `DB_ROOT_PASSWORD` in the untracked env file.
3. Restart the app, then confirm `/api/ready` and `/api/health`.
4. Rotate `JWT_SECRET` last. This signs everyone out, so do it after the database restart is healthy.
5. Confirm legacy OAuth and password routes still return HTTP 410. Login stays PGP signed-challenge only.
6. Run `node scripts/check-prod-env.mjs --file .env.staging` or `--file .env.production`.

- [ ] `JWT_SECRET` — at least 48 characters; rotating it signs everyone out
- [ ] `DB_PASSWORD` and `DB_ROOT_PASSWORD`
- [ ] `DATABASE_URL` updated to match the new database password
- [ ] Legacy OAuth variables stay unused; do not restore OAuth login
- [ ] `CADDY_ACME_EMAIL` is an operator mailbox, not a committed personal secret
- [ ] Optional provider keys (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, Stripe keys) remain unused while financial features are off
- [ ] Old `.env` files removed from laptops and password managers that stored archive defaults
- [ ] Confirm `.env.production` and `.env.staging` are untracked (`git status`)
- [ ] Staging `PUBLIC_URL` / `CANONICAL_ORIGIN` stay `https://staging.skycoin4444.com`
- [ ] Production `PUBLIC_URL` / `CANONICAL_ORIGIN` stay `https://skycoin4444.com`

## MySQL migration

1. Snapshot or dump the current database.
2. Apply migrations on staging first:

```bash
docker compose --env-file .env.staging -f docker-compose.prod.yml run --rm migrate
```

The production Compose stack also runs the `migrate` service before the app starts.

3. Verify:

```bash
pnpm db:verify
```

4. Confirm `/api/health` reports the database healthy.
5. Keep `ENABLE_FINANCIAL_FEATURES=false` during and after migration.

See `DATABASE_MIGRATION_AND_BACKUP.md` for additive-migration rules.

## Encrypted backups

Store the dump off the VPS. Keep the encryption key out of the dump directory and out of git.

```bash
umask 077
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
mariadb-dump --single-transaction --routines --triggers skycoin4444 \
  | gzip \
  | openssl enc -aes-256-cbc -salt -pbkdf2 -iter 200000 \
      -pass file:/root/skycoin-backup.key \
      -out "/var/backups/skycoin4444-${STAMP}.sql.gz.enc"
```

Restore drill:

```bash
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 \
  -pass file:/root/skycoin-backup.key \
  -in "/var/backups/skycoin4444-${STAMP}.sql.gz.enc" \
  | gunzip \
  | mariadb skycoin4444_restore_drill
```

Retain 7–30 days. Run `pnpm db:backup-drill` for the local unencrypted restore check and `pnpm db:encrypted-backup-drill` for the AES-256-GCM round trip. The encrypted drill dumps the source database, encrypts it, verifies checksums, decrypts, restores into a disposable database, then drops only that disposable copy. Production off-host retention remains an operator step.

OpenSSL 3 `enc` does not support AES-GCM on this toolchain, so the drill uses Node's OpenSSL-backed `aes-256-gcm` helper in `scripts/encrypted-backup.mjs`.

## Monitoring

Probe these endpoints from staging before any production DNS change:

- `GET /api/live` — process liveness, no database dependency. HTTP 200 JSON `{ "status": "live", "timestamp": "<ISO-8601>" }` with `Cache-Control: no-store`
- `GET /api/ready` — readiness. HTTP 200 JSON `{ "status": "ready", "database": "healthy", "timestamp": "<ISO-8601>" }`, or HTTP 503 when MariaDB is unavailable. Also sends `Cache-Control: no-store`
- `GET /api/health` — honest process and database status. Confirm `financialFeaturesEnabled: false` and `pgpRegistrationEnabled: false`. Sends `Cache-Control: no-store`
- `GET /api/runtime-config` — public runtime flags only. `{ "sentryEnabled": false, "sentryIngestOrigin": null }` when no DSN is configured. Never returns secrets.

These payloads must not include secrets, connection strings, or environment dumps.

Suggested alert thresholds:

- Liveness down for 2 minutes: critical
- Readiness down for 5 minutes: critical
- `/api/health` reporting `degraded` for 5 minutes: warning
- Repeated 5xx or certificate errors during the first TTL window: page the operator

### External uptime monitor

This repository does not connect a monitor. After a host is reachable, create two HTTPS checks:

1. `https://staging.skycoin4444.com/api/live` every 30s; alert after 2 minutes of non-200
2. `https://staging.skycoin4444.com/api/ready` every 30s; alert after 5 minutes of non-200
3. After production cutover, repeat the same checks against `https://skycoin4444.com/api/live` and `https://skycoin4444.com/api/ready`
4. Expect HTTP 200. Treat `/api/ready` 503 as a database incident, not an app restart by itself
5. Add a TLS expiry warning at 14 days
6. Keep financial features and PGP registration disabled while monitoring
7. Optional error tracking: set `SENTRY_DSN` (and optionally `VITE_SENTRY_DSN`) only in the host environment. Leave both blank to keep Sentry fully disabled.

Local rehearsal: `SMOKE_BASE_URL=http://127.0.0.1:3000 node scripts/smoke-verify.mjs`

The smoke script also checks that rewritten honest unpublished catalog shells such as `/dating`, `/nsfw-feed`, `/sentiment`, `/devops`, `/language-partners`, `/video-chat`, `/webhooks`, `/game/dice`, `/mining`, `/vesting`, `/admin-orders`, `/school`, `/crm`, `/audit-log`, `/token`, `/ai-trading`, `/privacy`, and `/ghost-mode` return HTTP 200 with CSP. Those pages must keep financial features and PGP registration disabled.

Starter Prometheus/blackbox files live in `deploy/monitoring/`. They are templates only. No external monitor is connected from this repository. See `deploy/monitoring/README.md` for probe intervals, TLS checks, and how to wire an uptime monitor.

## Go-live cutover

Only after the operator says go live:

1. Confirm staging checklist is complete.
2. Confirm production Compose stack is healthy on the VPS with no public DNS yet, or confirm the managed host is ready.
3. Confirm financial features and PGP registration are still false.
4. Publish the production DNS records or Cloudflare nameservers listed above.
5. Wait for Caddy or the platform to present a valid certificate for `skycoin4444.com`.
6. Verify with these read-only commands after DNS answers. `.net`, `.info`, and `.store` are already on Cloudflare nameservers. `.com` is waiting on IONOS DNSSEC completion. Do not change nameservers from this repository.

```bash
curl -fsS https://skycoin4444.com/api/live
curl -fsS https://skycoin4444.com/api/ready
curl -fsS https://skycoin4444.com/api/health
curl -fsSI https://skycoin4444.com/ | grep -iE 'HTTP/|strict-transport-security|content-security-policy'
curl -fsSI https://www.skycoin4444.com/ | grep -iE 'HTTP/|location'
curl -fsSI https://skycoin4444.net/ | grep -iE 'HTTP/|location'
curl -fsSI https://www.skycoin4444.net/ | grep -iE 'HTTP/|location'
curl -fsSI https://skycoin4444.info/ | grep -iE 'HTTP/|location'
curl -fsSI https://www.skycoin4444.info/ | grep -iE 'HTTP/|location'
curl -fsSI https://skycoin4444.store/ | grep -iE 'HTTP/|location'
curl -fsSI https://www.skycoin4444.store/ | grep -iE 'HTTP/|location'
curl -fsS https://staging.skycoin4444.com/api/live
curl -fsS https://staging.skycoin4444.com/api/ready
curl -fsS https://skycoin4444.com/media/founder-1-glasses.jpg -o /dev/null -w '%{http_code} %{content_type}\n'
```

Expected: apex and staging probes return HTTP 200; alias hosts return `301` to `https://skycoin4444.com/...`; HSTS and CSP are present on the apex host; founder media returns `image/jpeg`. Also confirm `https://skycoin4444.com/api/oauth/callback` returns HTTP 410.
7. Watch logs for certificate, migration, or 5xx errors for at least one TTL window.

## Rollback

1. If the new host is unhealthy, restore the previous DNS `A`/`AAAA` records or previous nameservers. With TTL 300, resolvers should recover within minutes.
2. If the new database is bad, stop the app, restore the latest encrypted dump onto a clean database, and start the previous known-good image.
3. If certificates fail, leave Cloudflare on DNS-only, confirm ports 80/443, and inspect Caddy logs. Do not switch SSL mode to Flexible.
4. Keep staging running until production has been stable.
5. Do not enable financial features or PGP registration as part of rollback.

## Public media and object storage

Home, About, Dashboard, Legendary Status, and the watch preview use bundled files under `/media/`. They do not require object storage. Watch-to-earn payouts, embed SDK widgets, and Sky School certificates stay unpublished.

Live storage prefers S3-compatible configuration, including Cloudflare R2. Forge remains an optional fallback. The in-memory `s3Adapter` in `server/production-integrations.ts` is a unit-test mock and is not the production storage path.

Required names when enabling S3-compatible storage:

- `S3_BUCKET`
- `S3_ACCESS_KEY_ID` or `AWS_ACCESS_KEY_ID`
- `S3_SECRET_ACCESS_KEY` or `AWS_SECRET_ACCESS_KEY`
- `S3_REGION` or `AWS_REGION`, or `S3_ENDPOINT` for R2 (`auto` is used when only the endpoint is set)
- `S3_ENDPOINT` for Cloudflare R2, for example `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`
- `S3_FORCE_PATH_STYLE=true` when the provider needs path-style URLs

R2 aliases `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ENDPOINT`, and `R2_REGION` are accepted when the `S3_*` names are unset.

`/api/upload` stays authenticated. When storage is unconfigured it returns HTTP 503. When storage is configured it stores the object and returns `/manus-storage/{key}`.

`/manus-storage/*` proxies configured object storage. When storage is not configured:

- Known legacy founder keys return the bundled founder JPEGs with HTTP 200
- Unknown keys still return HTTP 503
- Path traversal keys still return HTTP 400

When S3-compatible storage is configured, missing objects return HTTP 404 unless a known founder fallback exists. Partial S3/R2 configuration fails `node scripts/check-prod-env.mjs`.

Do not treat a 200 founder fallback as proof that object storage is configured. Never print access-key values in logs or tickets.

## What this repository will not do

- It will not change IONOS or Cloudflare DNS.
- It will not start a public listener on a production domain from this environment.
- `deploy.sh` exits non-zero and does not push, commit, or call an external deploy API.
