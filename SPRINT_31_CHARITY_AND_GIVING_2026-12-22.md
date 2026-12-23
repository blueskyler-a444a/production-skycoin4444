# SKYCOIN4444 — Sprint 31: Charity and giving

Date: 2026-12-22

## Delivered
- Added `charity.transparencyNote` public procedure that clearly distinguishes:
  - Pledges / simulated amounts (not verified transfers)
  - Verified donations (require payment-provider or on-chain confirmation — currently none connected)
  - `raisedAmount` must not be treated as confirmed funds
  - Explicit `noFundsMoved: true`
- Donation endpoint remains fail-closed (no funds moved or recorded).
- Existing campaign discovery and review workflow remain intact.
- Added static regression tests in `scripts/charity-transparency.test.mjs`.

## Verification
- `node --test scripts/charity-transparency.test.mjs`: passed.

## Limitations
- No payment provider is connected.
- Campaign review workflow is present but not fully audited in this sprint.
- No live database test was run.

## Next
Sprint 32 focuses on community (events, channels, creator tools).
