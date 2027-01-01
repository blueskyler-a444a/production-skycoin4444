# Wave 1 Depth — Lawful Version

Stacked on PR #271. Merge order: #267 → #268 → #269 → #270 → #271 → this PR.
Nothing merged or deployed. Skyler reviews and merges.

## Scope
Shop, Identity, HOPE, SkyCommunity + SkyChat, SkySchool, Agents, Charity.
Depth over breadth: each area has a real workflow, permissions, notifications,
mobile design, a quality metric, and a definition of done
(`shared/wave1-depth.ts`, audited by `wave1Audit()`).

## Frontend
Screen contracts for home + detail per area: loading/empty/error/success
states, 44px touch targets, visible focus, reduced motion, large text,
screen-reader labels, trust label always shown.
Components in `client/src/components/Wave1Screens.tsx` on SkyPrimitives.
Live data wiring is a follow-up; components render contract states today.

## Persistence (scaffolding only)
Repository interface + in-memory implementation + table plan.
Ledger is source of truth; balances derived; checkout transactional;
backward-compatible migrations; restore drill before staging.
Nothing executed. No production DB touched. Staging deploy only after
Skyler approves hosting, domain, and budget (see PR #270 staging plan).

## Guardrails (unchanged, by design)
Testnet / simulated credits only. No gambling, no token pumping, no fake
engagement, no payments/payouts, no custody, no minting/transfers.
Mainnet gated behind the PR #271 readiness board. AI agents always
disclosed. `validateWave1Action()` enforces this in code and tests.

## Honest status
Implemented and tested as domain logic + screen contracts in simulation.
Not deployed. Not operational. Full repo check/lint/vitest and CI on this
PR are the real check; isolated logic checks are reported in the PR body.
