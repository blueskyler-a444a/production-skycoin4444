# Skycoin4444 10/10 Execution Plan

Honest status: definitions, budgets, and guardrails. Metrics get
measured on testnet staging after Skyler approves hosting/domain/deploy
(see `TESTNET_STAGING_PLAN.md`). Nothing deployed here; simulated
credits; Sepolia only; no real money, payments, custody, or mainnet.
Machine-readable version: `shared/ten-out-of-ten.ts` + tests.

## 1. First 60 seconds (activation)

Welcome -> secure account (PGP/passkey) -> interests -> HOPE introduces
itself -> guided tour -> join community -> first conversation -> first
karma. Progressive disclosure; skipping is always allowed, never punished.

Metrics: median time-to-first-value (<60s), activation rate (first
conversation + first karma, >=60% after staging baseline), per-step
drop-off (<15%), HOPE intro completion/skip (>=80%), D1 return
(baseline, then weekly improvement). Privacy-preserving aggregates only.

## 2. Signature trio depth

- **HOPE AI**: memory consent/export/delete, tool-use approval gates,
  eval suite, next-best-action, voice + on-device routing. Quality:
  task completion, eval pass rate, approval-gate violations = 0.
- **SkyCommunity + SkyChat**: faces-first feed, forward-secret chat
  design, presence/typing/receipts, moderation + appeals, local
  discovery. Quality: weekly active community, chat delivery >=99.9%
  on staging, report resolution time.
- **SkySchool**: skill tree, adaptive lessons, HOPE tutor, certificates
  as verifiable credentials, kid-safe classes, instructor analytics.
  Quality: completion rate, mastery gain, certificate verification.

## 3. Daily loop

HOPE brief (opt-in, quiet hours), three quests (learn / connect /
contribute), grace-day streak (missing a day never destroys progress),
agent away-report with receipts, co-op goal + festival. Weekly:
governance, charity matching, new course, leaderboard reset. Ethical
stickiness only: no dark patterns, gambling, pay-to-win, punitive loss.

## 4. Speed / polish budgets + states

Budgets (staging, regressions block release): LCP <=2.5s p75 mobile,
INP <=200ms p75, CLS <=0.1, core API p95 <=400ms, chat delivery
>=99.9%, error rate <0.5%, WCAG AA + keyboard/screen-reader pass on
signature journeys. Every surface ships loading, empty,
error-with-recovery, and success states — `uiStateAudit` enforces it;
a missing state means not done.

## 5. Trust labels / receipts / appeals

Every surface labeled live / beta / simulation / unavailable. AI agents
always disclosed. Consequential actions issue verifiable receipts.
Moderation and credit decisions have an appeal path with SLA.
`trustSurfaceCheck` fails closed when any leg is missing.

## 6. Economy circulation

Sources: contribution rewards, creator sales, school completion,
charity matching. Sinks: shop, courses, agent services, charity,
collectibles (no loot boxes). Weekly circulation ratio (utility spend /
issuance) with public treasury/fee/burn reconciliation. Simulated
credits on staging; spending caps + cooldowns; no cash-out until legal
gates; demand from utility, never pumping or fake activity.

## 7. Creator flywheel

Creator Studio + SkyLive + Dream Studio publish into one shop; revenue
share in credits on a transparent ledger (70/20/10 games split);
audience tools (shelves, drops, live Q&A, analytics); remix with
attribution/provenance. Metrics: creators earning weekly,
repeat-publish rate.

## 8. Fayetteville local roots

Living Fayetteville map (check-ins, local quests, business shelves),
Events & Local (chess nights, networking, charity drives, personhood
check-in), Local Services + Jobs & Gigs with reputation/escrow design,
honest community bridges (real photo, real story, no spam). Metrics:
events attended, local creators/businesses active weekly.

## 9. Feedback engine / experiments / weekly scorecard

Channels: in-app feedback with context, HOPE theme collection with
consent, staging user interviews, public known-issues. Experiments:
consent required, pre-registered hypothesis + success + guardrail
metrics, dark patterns banned (`validateExperiment` enforces), results
published in the weekly scorecard: activation, trio health, daily loop,
quality budgets, trust/appeals, circulation, local, feedback/experiments,
engineering (CI, uptime, restore drill, security findings). One page,
honest numbers, staging-labeled until production gates pass.

## 10. Engineering excellence

CI green before merge (typecheck, lint, shared/static/DB suites);
Skyler merges. Staging = Sepolia + simulated credits + TESTNET labels +
manual promotion. Monitoring: health, errors, latency, alerts, status
messaging. Backups automated with restore drills; rollback rehearsed.
Security review + pentest before money surfaces; secrets in manager
only. Definition of done per feature: workflow, backend, permissions,
notifications, mobile, all UI states, tests, docs/support, staging
verification. Implemented, tested, deployed, operational stay distinct.
