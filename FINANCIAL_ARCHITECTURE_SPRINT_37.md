# Financial architecture notes (Sprint 37)

- Added public `financialStatus` endpoint that reports ENABLE_FINANCIAL_FEATURES and explicitly states transfers, staking, trading, and rewards are disabled.
- Existing per-router fail-closed checks remain.
- No real payment processor, custody, or market data source is connected.
- Do not present simulated balances as real funds.
