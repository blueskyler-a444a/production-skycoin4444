# Sprint 106 — SkyTrade market-data foundation

**Status:** Implementation and automated validation completed; final review fixes in progress  
**Branch:** `docs/sprint-106-kickoff`  
**Tracking:** [Issue #64](https://github.com/blueskyler-a444a/production-skycoin4444/issues/64)  
**Commercial objective:** Improve buyer confidence toward the $100,000 asking-price goal through verified functionality and evidence. This is a target, not an appraised value.

## Baseline at kickoff

- The repository README describes the product as development / early-access preparation, not a verified production financial service.
- Financial features and public PGP enrollment are documented as fail-closed pending implementation and independent review.
- The latest inspected `main` commit is `a9f2af2` (release integration PR #60).
- Open PRs #1, #2, #37, #50, #61, #62, and #63 were visible during kickoff review. Reconcile relevant changes before making overlapping edits.
- The trading-room routes and shared price service have now been inspected. The room is a paper simulator; market data comes from multiple public or optional-key providers, and quote freshness is surfaced in the UI.

## Sprint goals

1. Map the existing trading-center routes, components, API procedures, database schema, and tests.
2. Classify each capability as live, simulated, incomplete, or unavailable.
3. Verify market-data source attribution, timestamps, caching, stale-data behavior, rate limits, and secret handling.
4. Verify that any portfolio or paper-trading features use clear simulation labels and cannot move real funds.
5. Keep brokerage execution, custody, deposits, withdrawals, swaps, staking, token sales, and payouts out of scope.
6. Add focused regression tests and preserve test logs.
7. Update product and release documentation to reflect only verified behavior.

## Acceptance checklist

- [x] Initial implementation map completed: `/trade-room` uses `tradeRoomRouter` and `shared-price-service`; `/crypto` is the market hub; `/coins/trump` and `/coins/doge` use the meme-coin snapshot route; `/portfolio` explicitly reports that verified holdings are unavailable.
- [x] Initial capability inventory recorded below; deeper route-by-route validation remains open.
- [x] Provider sources and coverage documented from code: CoinMarketCap (optional key) / CoinGecko public for crypto, Coinbase public candles/order book where supported, Finnhub/Twelve Data/Alpha Vantage optional stock providers with Stooq fallback, Frankfurter/ECB FX, gold-api metals, and FRED daily energy series.
- [x] Freshness safeguard added in both UI and API: show board fetch time, provider warning state, selected-symbol quote availability/source; disable the paper-order button and reject server requests when a selected quote is stale, unavailable, or modeled.
- [ ] No provider secrets exposed to client bundles or committed.
- [ ] Simulated balances and orders are clearly identified as demo data.
- [ ] Financial feature flags remain fail-closed.
- [x] Focused tests, typecheck, lint, build, bundle-size check, and Playwright smoke gate passed on the current PR head before the final stale-cache regression was added; rerun all gates after this fix.
- [x] CI evidence recorded; final stale-cache regression and refreshed evidence are part of the current review follow-up.

## Verified implementation inventory

| Area | Current code evidence | Status |
|---|---|---|
| Trading room | `client/src/pages/TradeRoom.tsx`, `server/trade-room-router.ts` | Paper-trading UI and API exist; no real order execution |
| Market data | `server/shared-price-service.ts` | Multiple external public/delayed sources; provider status is aggregated |
| Portfolio | `client/src/pages/Portfolio.tsx` | Intentionally unavailable until a verified wallet/data integration exists |
| TRUMP / DOGE snapshots | `client/src/pages/CoinMarket.tsx`, `server/meme-coin-router.ts` | Separate market snapshot and price-alert path |
| Real-money capability | `server/routers.ts` `financialStatus` | Trading, transfers, staking and rewards reported disabled |

## Sprint 106 implementation update

- Added `data-testid="trade-room-data-health"` to the trading-room UI. It displays the market-board check time, aggregate provider warning, selected quote state, and quote source.
- The paper-order button is disabled unless a token exists and the selected symbol has a non-stale quote; pending submissions are also disabled.
- The server now independently rejects paper orders when the selected market quote is missing, stale, or modeled, so bypassing the UI does not bypass this guard.
- SKY444T is explicitly identified as a modeled testnet utility credit, not a live market asset; both UI and API block it from paper orders.
- Extended trade-room tests to assert snapshot freshness metadata, reject orders when market-data providers are unavailable, and reject modeled SKY444T orders.
- Changes are committed to `docs/sprint-106-kickoff`; they have not been merged or deployed. A final review found that the shared-feed adapter could relabel an expired cached response as fresh. The adapter now consumes an explicit freshness snapshot, and a regression test covers a successful fetch followed by an upstream failure. Rerun CI before merge.

## Validation commands

Run in a clean environment and record actual output:

```bash
pnpm check
pnpm lint
pnpm test
pnpm test:static
pnpm build
pnpm release:gate
```

Run database integration and migration checks when schema changes are introduced.

## Kickoff update

This document records the sprint scope, audit findings, and first implementation increment. No real-money trading, production deployment, or completed full release validation is claimed.
