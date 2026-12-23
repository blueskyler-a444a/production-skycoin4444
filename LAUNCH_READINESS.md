# SKYCOIN4444 — Launch Readiness & Operator Guide

## Important status

This repository is a substantial application codebase, not a verified live business or audited financial product. The previous deployment notes and README contain unsupported claims (for example, uptime, latency, test coverage, valuation, token yields, and “44 autonomous agents”). Treat those as unverified marketing statements, not measured results. This package does not certify the application as production-safe.

**Credential incident:** the supplied archive contained database credentials, an OpenAI key, and Stripe test credentials in `.project-config.json` and `PRODUCTION_DEPLOYMENT.md`. Those values have been removed from this cleaned package. Revoke/rotate every exposed credential in its provider dashboard before doing anything else. Also rotate any connected Git/AWS credentials that were included in the original project configuration. Do not reuse the exposed values.

## What was prepared

- Container build for the Node 22 application.
- Docker Compose stack for the app, MySQL 8.4, and Redis 7.
- `.env.example` with placeholders only.
- Startup preflight script.
- A cleaned deployment guide with no embedded credentials.

## What still blocks a public launch

1. **Authentication:** the current login flow is Manus OAuth-specific (`/api/oauth/callback`, Manus SDK endpoints). You must have a valid Manus app registration and production OAuth configuration. This package does not replace it with independent email/Google auth.
2. **Database:** create a fresh database and set a new `DATABASE_URL`; review and apply the included Drizzle migrations to that database.
3. **AI:** set a new provider API key if you want live AI responses. Provider usage is billed separately and can vary with traffic/model.
4. **Payments:** leave Stripe disabled until a business account, product/prices, webhook endpoint, and webhook secret are configured and tested. Start in test mode; do not collect real funds before legal and operational review.
5. **Crypto/token functionality:** wallet custody, token issuance, staking/yield, swaps, and financial claims require independent smart-contract/security audits and jurisdiction-specific legal review. Do not accept deposits or promise returns based on this code alone.
6. **External services:** media storage, maps, voice, analytics, OAuth and other platform-specific integrations may require credentials not included here.
7. **Quality gates:** install/build/typecheck/tests must run in CI and pass. This execution environment could not download dependencies, so no successful build or test result is claimed for this package.

## Local / VPS launch path

1. Install Docker Engine and Docker Compose v2.
2. Copy `.env.example` to `.env` and set fresh credentials. Generate a secret with `openssl rand -hex 32` for `JWT_SECRET`. Set `DB_PASSWORD` and `DB_ROOT_PASSWORD` to long random values in `.env` as well; they are used by `docker-compose.yml`.
3. Fill the Manus OAuth values from your own app registration. The frontend values `VITE_APP_ID` and `VITE_OAUTH_PORTAL_URL` are baked into the frontend at build time, so rebuild after changing them.
4. Run `node scripts/preflight.mjs`.
5. Run `docker compose build app` and `docker compose up -d db redis`.
6. Apply migrations from the project root with your configured environment: `pnpm install --frozen-lockfile` then `pnpm exec drizzle-kit migrate`.
7. Run `docker compose up -d app` and verify `https://YOUR_DOMAIN/api/health` through your HTTPS reverse proxy.

The Compose file exposes port 3000; put it behind a managed TLS reverse proxy/load balancer and restrict direct public access to the database and Redis. Back up MySQL and test restore before onboarding users.

## Cost model

There is no single “energy” fee. Expect separate bills for compute/hosting, managed database or disk backups, AI API tokens, object storage/bandwidth, email/SMS if enabled, domain/DNS, payment processing, and monitoring. Crypto network fees apply only to on-chain operations. Start with low provider spend limits and usage alerts. Do not fund a production wallet or treasury as a substitute for an audited custody design.

## Release gate

Do not call the service launch-ready until: exposed credentials are rotated; OAuth works on the production domain; migrations and backup/restore are verified; build/typecheck/tests pass in CI; payment webhooks are verified in Stripe test mode; security review and penetration testing are complete; privacy/terms/refund/support processes are published; and all crypto contracts/custody flows are independently audited or disabled.

## Additional PGP authentication gate

The repository contains a PGP authentication backend foundation, but it is **not production-ready**. `PGP_REGISTRATION_ENABLED=false` is the default and must remain false until the enrollment flow is complete. In particular, the current registration endpoint does not require proof that the registrant controls the submitted private key, and no complete browser-side signing interface is present. Do not enable public PGP registration until the findings and tests in `SECURITY_FINDINGS_PGP.md` are resolved and independently reviewed.

For a controlled presentation, use the demo guidance in `DEMO_READINESS.md` and `DEMO_RUN_OF_SHOW.md`. Clearly label development features and disable all real-money and token flows.
