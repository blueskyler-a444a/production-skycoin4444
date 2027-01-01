# Production Path (design only — nothing here deploys anything)

## Persistence design (paper/agent/shop/super-app state)
- Today: process-local state, resets on restart (documented).
- Design: MySQL tables via existing Drizzle setup for portfolios,
  agent audit/approvals, shop orders/entitlements, quests/streaks,
  appeals, support tickets, treasury ledger (append-only, hash-linked).
- Invariants in DB constraints: balances >= 0, supply reconciliation
  job, escrow releases sum to 100%, idempotency keys on checkout.
- Migrations: reviewed PRs only; no production DB mutation without
  Skyler's explicit approval per change.

## Deployment
- CI: typecheck, lint, shared tests, static suite, dependency scan.
- Staging mirrors production shape with simulated credits.
- Feature flags for every new area; kill switches for agents.
- Rollback plan per release; status page from day one.

## Backups & recovery
- Automated DB backups + restore drills (existing scripts reviewed),
  export manifests for user data, audit-chain checkpoints.
- RPO/RTO targets set before public launch [TBD with Skyler].

## Monitoring
- Perf budgets (shared/technology.ts), error tracking, agent policy
  decision metrics, approval-queue age alerts, economy reconciliation
  alarms, support SLA dashboards.
