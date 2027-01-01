# Skycoin4444 Engineering Strategy

Reconciled with SCOPE_LOCK.md waves and docs/ROADMAP_RECONCILIATION.md.
Machine-readable artifacts: `shared/engineering.ts` (tested).
Backlog: docs/BACKLOG.md. Audit snapshot: docs/REPO_AUDIT.md.

## Foundation
Modular architecture (shared domain modules + tRPC routers + React/TS
client), Node/Express/tRPC, MySQL (Drizzle), WebSockets/events,
Redis/BullMQ (phased transport; queue logic shipped), automated
deployments (CI gates; production approval is Skyler's per release),
security program (docs/TECHNOLOGY.md), unit/integration/e2e testing,
monitoring/status/perf budgets.

## 15 areas / parallel workstreams
SkyChat · SkyCommunity · HOPE AI · SkySchool · Language Exchange ·
SkyLive · SkyGaming · Marketplace · Digital Assets/Web3
(**restricted until audited**) · Creator Studio · HOPE Charity ·
Administration/Operator Console · Identity/Security ·
DevOps/Infrastructure · Mobile/Accessibility.
Each workstream produces code + tests + docs in reviewable PRs.
No self-merging. Finance stays early-access/experimental.

## Phases
1. **Stabilize** — audit, broken journeys, identity/permissions,
   testing foundation, staging verification (verify only).
2. **Core experience** — SkyChat realtime, social+conversations,
   notifications, HOPE, onboarding.
3. **Expand** — SkySchool/language exchange, SkyLive, marketplace,
   creator studio.
4. **Scale/optimize** — Redis/BullMQ, DB optimization, caching,
   mobile/low-power performance, observability.
5. **Commercial readiness** — legal gates, operations staffing,
   credits pricing, launch review. Real money only after counsel +
   audit + Skyler approval.

Phase ↔ wave mapping: Phase 1-2 ≈ Wave 1, Phase 3 ≈ Wave 2,
Phase 4 spans Waves 2-3, Phase 5 gates public launch.

## Per-module release checklist
Frontend · backend · schema/migrations · authz · validation/errors ·
unit · integration · e2e · mobile · accessibility · performance ·
security review · monitoring/logging · docs · staging verification ·
production approval (Skyler). Evaluated by `releaseReadiness()`;
UI existing is not readiness.

## Shared platform services
Identity/permissions, notifications, realtime events, jobs queue,
audit/receipts, search/recommendations, media pipeline, analytics,
feature flags/status, escrow/credits ledger. See
`SHARED_PLATFORM_SERVICES` in shared/engineering.ts.

## Success metrics
Registrations, WAU, 7-day retention, message delivery, AI task
completion, learning completion, marketplace conversion
(fulfilled, refund-adjusted), uptime, security incidents, support
resolution. Definitions/targets/guardrails: `SUCCESS_METRICS`.
No price/valuation metrics. Ever.

## Immediate priorities
1. Repo audit + route/API/table/module map (docs/REPO_AUDIT.md).
2. Broken-journey sweep on Wave 1 flows.
3. Shared identity/permissions hardening.
4. SkyChat realtime foundation.
5. Social + conversations; notifications.
6. HOPE integration (memory consent, next-best-action).
7. Shared testing foundation (unit/integration/e2e).
8. Staging/production verification — **verify only; do not deploy
   or mutate production** without Skyler's per-change approval.

## First 30–60 days
Reliability, messaging, social, HOPE, onboarding (days 1-30);
notifications, shared testing, operator console, performance/
low-power, Fayetteville beta readiness (days 31-60).
