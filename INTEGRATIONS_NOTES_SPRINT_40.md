# Integrations notes (Sprint 40)

- Added public `integrationStatus` that reports whether Stripe, OAuth, and LLM credentials appear configured (boolean only).
- Explicitly states credentials stay in environment variables, are never returned, and failures are fail-closed.
- Existing payment and webhook code remains gated.
- Follow-ups: secret rotation tooling, webhook signature verification audit, and retry/backoff policies.
