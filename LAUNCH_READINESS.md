# SKYCOIN4444 — Launch Readiness & Operator Guide

**Last reconciled:** 29 December 2026. This file previously conflicted with later CI and deploy evidence. Current PASS/FAIL detail is in `docs/audit/release-status-2026-12-29.md`.

## Important status

This repository is a substantial application codebase, not a verified live business or audited financial product. Unsupported marketing claims (uptime, valuation, token yields, “44 autonomous agents”) remain unverified.

**Credential incident:** the supplied archive contained database credentials, an OpenAI key, and Stripe test credentials in `.project-config.json` and `PRODUCTION_DEPLOYMENT.md`. Those values have been removed from this cleaned package. A Resend key was later pasted in chat. Revoke and rotate every exposed credential before doing anything else. Follow `docs/ops/credential-rotation-checklist.md`. Do not reuse the exposed values. Do not paste replacement secrets into git or chat.

## What is true on 29 December 2026

- Staging and production are deployed on Railway with MySQL 9, not Postgres.
- GitHub CI `verify` passed on `7096bd6` ([run 52461127350](https://github.com/blueskyler-a444a/production-skycoin4444/actions/runs/52461127350)).
- Login is email and/or PGP. Legacy Manus OAuth login routes return HTTP 410.
- Production HTML no longer inlines the Manus runtime.
- Live `/api/health` currently reports `financialFeaturesEnabled: true` on both hosts. That contradicts the required safe default. The owner should set `ENABLE_FINANCIAL_FEATURES=false` until legal and security review.
- Wallet, token, staking, and swap features stay experimental even if a flag is on.
- Railway MySQL volume backups were not configured (0 backups, no schedule).

## What still blocks a public launch

1. **Credential rotation:** owner action, checklist linked above.
2. **Financial flag:** live hosts currently enable financial features. Keep them disabled until review.
3. **PGP:** signed-challenge registration and login exist, and recovery via email token is implemented on the foundation branch. Independent review is still required. Private keys must stay in the browser.
4. **Backups:** schedule logical dumps to the existing S3 bucket and test restore. Do not treat an untested dump as a backup.
5. **Payments:** Super Shop uses Stripe TEST mode. Live keys stay blocked. Do not collect real funds before legal and operational review.
6. **Crypto/token functionality:** custody, issuance, staking/yield, swaps, and financial claims require independent audits and legal review.
7. **Staging parity:** staging email login and S3 storage are behind production.

## Local / VPS launch path

1. Install Docker Engine and Docker Compose v2.
2. Copy `.env.example` to `.env` and set fresh credentials. Generate `JWT_SECRET` with `openssl rand -hex 32`.
3. Do **not** fill Manus OAuth values for login. `VITE_APP_ID` may remain a non-secret app label.
4. Run `node scripts/preflight.mjs`.
5. Run `docker compose build app` and `docker compose up -d db redis`.
6. Apply migrations: `pnpm install --frozen-lockfile` then `pnpm db:migrate`.
7. Run `docker compose up -d app` and verify `/api/health`, `/api/ready`, and `/healthz`.

The Compose file exposes port 3000; put it behind TLS and restrict database and Redis. Back up MySQL and test restore before onboarding users.

## Cost model

Expect separate bills for compute/hosting, database disk, AI tokens, object storage, email, domain/DNS, payment processing, and monitoring. Do not fund a production wallet as a substitute for audited custody.

## Release gate

Do not call the service launch-ready until: exposed credentials are rotated; live financial features are disabled or independently approved; migrations and backup/restore are verified on Railway; CI stays green; payment webhooks are verified in Stripe test mode; security review is complete; privacy/terms/support processes are published; and crypto custody flows are independently audited or disabled.

## PGP authentication gate

Signed-challenge registration and login are implemented. Production currently has registration enabled. Treat that as an owner decision, not as independent certification. Private keys must never be sent to the server. See `SECURITY_FINDINGS_PGP.md`.

For a controlled presentation, use `DEMO_READINESS.md` and `DEMO_RUN_OF_SHOW.md`. Label development features and disable real-money and token flows.
