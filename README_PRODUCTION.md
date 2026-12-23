# SKYCOIN4444 — Production Launch Kit

**Current status: deployment scaffolding prepared; public production launch is not yet verified.**

This repository contains a React/TypeScript frontend and Node/Express/tRPC backend, with MySQL/Drizzle persistence and integrations for AI, payments, media, and other services. The existing sign-in implementation is tied to Manus OAuth. A valid Manus app registration and production OAuth settings are therefore required unless the authentication layer is replaced.

## Start here

1. Read [LAUNCH_READINESS.md](./LAUNCH_READINESS.md) before spending money or enabling public traffic.
2. Rotate every credential found in the original archive. Those values were exposed and must not be reused.
3. Copy `.env.example` to `.env`, set fresh secrets and valid OAuth settings, and configure `DB_PASSWORD` and `DB_ROOT_PASSWORD`.
4. Run `node scripts/preflight.mjs`.
5. Build and start the included Docker Compose stack, then apply the Drizzle migrations as described in the launch guide.

## Local development

Requires Node.js 22 and pnpm 10.

```bash
pnpm install --frozen-lockfile
pnpm run dev
```

## Verification commands

```bash
pnpm run check
pnpm test
pnpm run build
```

These commands must pass in CI against the exact release commit. They have not been run successfully in the packaging environment because package registry access was unavailable.

## Do not rely on unverified claims

Previous project materials included valuation estimates, adoption/performance statistics, token yield projections, and statements that every feature was live. No independent evidence for those claims is provided in this code archive. They are not audited metrics, investment returns, or a certification of production readiness.

Crypto custody, staking/yield, token issuance, payments, and financial features should remain disabled until the relevant legal, compliance, operational, and independent security reviews are complete.
