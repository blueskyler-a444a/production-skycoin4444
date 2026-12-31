# Sprint 1 — SKYCOIN4444 Codebase Audit

**Audit date:** 29 December 2026  
**Baseline:** GitHub `main` at `a9f2af2b467276b4f9770bd03b616cb5e7991c66`  
**Purpose:** establish a practical repair order for a cohesive business centered on SkyTrade, HOPE AI, and Community.  
**Limit:** this is a repository-level first pass. File counts and source inspection do not prove that every route or feature works in a browser or in production.

## 1. Repository inventory

A recursive Git tree inventory of `main` returned:

| Measure | Count |
|---|---:|
| Tracked files | 2,288 |
| Client page TSX files | 411 |
| Server TypeScript files | 843 |
| Files matching test/spec naming | 265 |
| Top-level sprint documents | 74 |

The repository uses React 19, TypeScript, Vite, Node/Express, tRPC, Drizzle ORM and MySQL (per `package.json`, README and database configuration). The application is large and feature-rich, but its surface area creates navigation, ownership, integration and regression risk.

## 2. Product architecture and duplication findings

### SkyTrade — primary product

Relevant existing modules include:
- `client/src/pages/TradeRoom.tsx`
- `client/src/pages/Trading.tsx`, `TradingTerminal.tsx`, `Portfolio.tsx`, `TradingLessons.tsx`
- `server/trade-room-router.ts`
- `server/trade-room-store.ts`
- `server/shared-price-service.ts`
- `server/price-feed.ts`

The trading room already has chart, watchlist, order, book, alert and AI-explanation surfaces. The server exposes market catalog, quote, candle, book and paper-order procedures.

**Repair focus:** provenance and freshness for every quote; strict provider payload validation; honest unavailable states; supported-symbol mapping; clear simulation labeling; tests for stale, empty, malformed and rate-limited responses. Paper trading remains simulated. Do not add live execution, custody or financial advice.

### HOPE AI — secondary product

The repository has multiple AI pages, engines and integration layers (including `HopeAI.tsx`, `HopeHub.tsx`, `hope-ai-engine.ts`, `hope-ai-core-engine.ts`, and LLM integration modules).

**Repair focus:** select one canonical user-facing entry point; document provider dependencies; measure real usage and cost; enforce rate/budget limits; define privacy and retention; test fallback and refusal behavior. Avoid presenting multiple overlapping AI pages as separate completed products.

### Community — growth product

The repository contains many social, messaging, creator, group, language-exchange and live modules. A coherent first-time-user path is more valuable than adding more hubs.

**Repair focus:** choose one onboarding-to-learning-or-posting journey; ensure reporting, blocking, moderation and privacy controls work; verify persistence across restarts and multiple app instances; clearly label unfinished live experiences.

### Marketplace — consolidation already underway

The page inventory contains several physical-shopping/storefront candidates: `Marketplace`, `MegaMarketplace`, `SkyStore`, `DHgateShop`, `DigitalArtStore`, `EscrowShop`, `P2EShop`, `TokenStore`, and dedicated cart, checkout and order pages.

PR #69 already proposes a narrower physical-product experience: one `/marketplace` entry point, legacy storefront redirects, and four shopper-facing groups. Review and validate that existing PR rather than duplicating its work. Keep token/game-specific stores separate where their product model is genuinely different. Do not invent stock or product availability.

## 3. Current GitHub validation snapshot

| Workstream | Current verified state |
|---|---|
| Sprint 106 PR #65 | Open, not merged, non-draft; CI run 52483024332 completed successfully on commit `3d40e646`. |
| Valuation baseline PR #68 | Open, draft, not merged; CI run 52483541727 completed successfully on commit `730fa8e`. |
| Storefront consolidation PR #69 | Open, not merged; latest CI run 52484074674 was in progress when checked. |

Passing CI does not itself approve a merge. Merging to `main` may trigger Railway deployment, so no merge or production deployment is included in this audit.

## 4. Prioritized repair backlog

### P0 — Safety and operational integrity

1. Recheck live `/api/health` and `/api/auth/status` for staging and production.
2. Confirm `ENABLE_FINANCIAL_FEATURES=false` on both environments until independent legal/security review is complete.
3. Complete credential revocation and rotation using the existing owner checklist. Never put replacement secrets in GitHub or chat.
4. Configure scheduled Railway MySQL backups and complete a restore drill.
5. Keep public PGP enrollment gated pending independent review; verify recovery and key-revocation procedures.
6. Ensure no UI or API labels a mock, simulated, stale or cached value as live.

These are owner/operator tasks where credentials or Railway environment settings are involved; this repository PR does not change them.

### P0 — SkyTrade correctness

1. Complete review of Sprint 106 PR #65.
2. Then implement Sprint 107 market-data provenance and chart-quality work from issue #66.
3. Add per-quote provider, timestamp, freshness, delay and unavailable reason.
4. Reject malformed/empty provider payloads as fresh data; preserve stale state on cache fallback.
5. Remove fabricated zero-valued market summaries and unsupported symbol remapping.
6. Keep all orders simulated and reject stale/missing/modeled quotes.

### P1 — Navigation and storefront consolidation

1. Review PR #69; validate the four category filters and legacy redirects.
2. Build a complete route inventory from `client/src/App.tsx` and compare it to all in-app links.
3. Detect orphan pages, duplicate destinations, dead links and aliases.
4. Do not treat HTTP 200 alone as proof a route exists: SPA fallback may return the application shell for an unknown path.
5. Consolidate global navigation around Learn, Trade, HOPE AI, Community and Marketplace.

### P1 — Data integrity and integration

1. Trace critical user journeys from UI to tRPC/REST route to store/database.
2. Identify in-memory Maps used for user-owned or business-critical state.
3. Audit duplicated notification and messaging stores.
4. Replace simulated external actions with truthful queued/failed/unavailable states; never report delivery or payment success without provider confirmation.
5. Add restart, concurrency, multi-instance and provider-outage tests for critical workflows.

### P2 — Commercial evidence

1. Instrument activation, weekly/monthly active users and retention with privacy-conscious definitions.
2. Track actual paid customers, recurring revenue, refunds, margins and AI/hosting costs.
3. Never count paper trades, simulated commissions, test credits, mock checkouts or unpaid registrations as revenue.
4. Prepare an end-to-end demo with synthetic accounts and an evidence-backed feature-status matrix.

## 5. Acceptance criteria for Sprint 1

- [x] Count repository files and major client/server/test surfaces.
- [x] Identify the primary product pillars and their existing code entry points.
- [x] Identify overlapping storefront pages and an existing consolidation PR.
- [x] Check the current state of the dependent trading and marketplace PRs.
- [ ] Complete route-to-link inventory and browser verification.
- [ ] Complete critical UI-to-database journey map.
- [ ] Assign each issue a severity, owner, dependency and testable acceptance criterion.

## 6. Next sprint sequence

1. Finish Sprint 106 PR #65 review and merge only after human review; do not auto-deploy without explicit production approval.
2. Complete Sprint 107 market-data correctness.
3. Review/validate PR #69 for one physical marketplace.
4. Run the route/link inventory and repair highest-impact navigation defects.
5. Start HOPE AI and Community integration only after the core trading and onboarding journeys are reliable.

**Definition of done:** a buyer can understand the product in minutes, repeat the main demo journeys, inspect reliable technical evidence, and distinguish live functionality from prototype or simulation.
