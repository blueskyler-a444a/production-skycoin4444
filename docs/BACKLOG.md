# Repository-Backed Backlog

Ordered by phase (ENGINEERING_STRATEGY.md) and SCOPE_LOCK waves.
Each item = code + tests + docs + reviewable PR. Status honesty:
planned / implemented / tested / deployed / operational.

## Phase 1 — Stabilize (Wave 1)
- [x] Repo audit snapshot (docs/REPO_AUDIT.md) — tested artifacts
- [ ] Route/API/table/module map generated from code (script + doc)
- [ ] Broken-journey sweep: auth, shop checkout, quests, HOPE chat
- [ ] Shared identity/permissions: session/device list, MFA enrollment UI
- [ ] Persistence design → implementation for paper/agent/shop state
- [ ] Integration tests for paperAgents router; e2e Wave 1 journeys
- [ ] Staging environment verification (verify only)

## Phase 2 — Core experience (Wave 1)
- [ ] SkyChat WebSocket transport (presence/typing/receipts logic shipped)
- [ ] Social feed + conversations frontend on design system
- [ ] Notifications inbox + push (quiet-hours logic shipped)
- [ ] HOPE frontend: brief, next-best-action, memory controls
- [ ] Onboarding first-60-seconds flow

## Phase 3 — Expand (Wave 2)
- [ ] SkySchool skill-tree UI; language exchange matching UI
- [ ] SkyLive streaming transport + audience chat moderation
- [ ] Marketplace supplier dashboards UI; commission reports
- [ ] Creator Studio analytics; Stories UI
- [ ] Investors monitor public page (transparency only)

## Phase 4 — Scale/optimize (Waves 2-3)
- [ ] Redis/BullMQ transport for job queue
- [ ] DB index/query optimization from slow-query evidence
- [ ] Low-power mode + bundle/perf budgets in CI
- [ ] Federation transport (ActivityPub HTTP signatures)
- [ ] ZK phase 1 range proofs (audit before claims)

## Phase 5 — Commercial readiness (gated)
- [ ] Legal gates per LEGAL_COMPLIANCE_ROADMAP.md
- [ ] Support/moderation staffing + SLA drills
- [ ] Launch readiness review with Skyler

## Restricted (until audited + legal + Skyler approval)
- Digital assets/Web3 beyond testnet simulation; real payments,
  payouts, custody, mainnet, live trading.
