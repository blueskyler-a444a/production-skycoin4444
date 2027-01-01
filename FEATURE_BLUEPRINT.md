# Skycoin4444 Feature Blueprint

Each module is a complete product: real workflow, backend,
permissions, notifications, mobile, measurable quality. Logic:
`shared/feature-blueprint.ts` (tested). Reconciled with SCOPE_LOCK.md
(30 areas) and ENGINEERING_STRATEGY.md (15 workstreams, 5 phases).
Trust labels everywhere: **live / beta / simulation / unavailable**.

## Modules
- **SkyChat:** channels, voice notes, threads, search/pins/bookmarks,
  calls/screen share/meeting rooms (Wave 3 transport), E2E ratchet,
  typing/receipts/blocking/reporting.
- **SkyCommunity:** customization, friends/connections, polls,
  invitations, feeds/discovery, local circles, stories.
- **HOPE AI:** history, document/file analysis, research with
  sources, saved projects, image/doc understanding, tool integrations
  with human approval, usage/cost/evals/safety visible.
- **SkySchool:** paths, downloads, exams, assignments/feedback/
  discussion, instructor dashboards/analytics, certificates.
- **Language Exchange:** proficiency profiles, availability matching,
  pronunciation practice, vocab/flashcards (spaced repetition),
  prompts/challenges, verified certificates.
- **SkyLive:** scheduled streams/reminders, co-hosts, private
  sessions, replays, discovery/calendar, stream health/analytics,
  labeled agent moderation.
- **SkyGaming:** rooms/invitations, history/stats, anti-cheat/fair
  play (human review, no heuristic bans), parental settings, no gambling.
- **SkyMarket:** comparisons, variants/reviews, saved items,
  tracking/cancel/refund state machine, storefronts/inventory,
  fraud/disputes/audit. **Payments/commissions/payouts disabled
  until verified** (simulated credits only).
- **Digital Assets/Web3:** address book, security alerts, fee
  explanations, educational explorer, confirmations/risk warnings.
  Experimental; simulated balance never implied real; mainnet off.
- **Creator Studio:** drafts/scheduling/revisions, media library,
  analytics, copyright workflows with appeals.
- **HOPE Impact:** verified orgs, milestones, receipts/impact
  summaries, collaboration, fraud review. Modeled, not tax receipts.
- **Operator Console:** roles/permissions, moderation/appeal queues,
  feature flags/service controls, health/errors/audit, agent
  oversight, abuse/fraud, reports, tickets/incidents.

## Shared services
Identity/permissions · notifications · realtime events · jobs queue ·
audit/receipts · search/recommendations · media pipeline · analytics ·
feature flags/status · escrow/credits ledger.

## Premium platform standards
Personalization with user control, search everywhere, responsive +
low-power mobile, WCAG AA accessibility, reliability budgets,
security program, performance baselines before claims, trust labels
on every surface.

## Architecture
React/TS client, Node/Express/tRPC, MySQL/Drizzle, WebSockets,
Redis/BullMQ (phased), shared domain modules in `shared/`, design
system tokens/components, CI gates, staging/prod separation.

## 7 engineering waves
1 Foundation+identity · 2 Communication · 3 Intelligence+learning ·
4 Live+commerce · 5 Play+impact · 6 Scale+mobile · 7 Commercial
readiness (gated). Maps to SCOPE_LOCK Waves 1-3 + Phase 5 gate.

## Definition of done
Workflow + backend + permissions + notifications + mobile +
measurable quality; release checklist (shared/engineering.ts) fully
green including Skyler production approval. UI alone is not done.

## First 10 priorities
See FIRST_10_PRIORITIES in shared/feature-blueprint.ts and
docs/BACKLOG.md.
