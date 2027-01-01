# Persistence + real Wave 1 screens

Simulation / testnet only. No real money, payments, custody, minting,
gambling, pumping, fake engagement, or mainnet. Nothing deployed, no
production database touched.

## What landed

- `shared/persistence.ts` — repository interface + in-memory implementation:
  ledger as source of truth (balances derived), idempotency keys,
  transactional all-or-nothing checkout with 5% fee / 2% charity split,
  entitlements, capped/expiring/revocable agent grants (safe scopes only),
  hash-chained receipts, quiet-hours notifications, versioned state
  snapshots for paper-trading / agent / shop / Wave 1 progress, and
  `persistenceAudit()` invariants.
- `shared/persistence.test.ts` — invariants: derived balance, idempotent
  replay, split math, failed checkout mutates nothing, grant cap/expiry/
  revocation, receipt chain, stale/corrupt snapshot rejection, quiet hours.
- `drizzle/schema-wave1.ts` — MySQL/Drizzle tables following `schema.ts`
  patterns; registered in `drizzle.config.ts`.
- `drizzle/0058_wave1_persistence.sql` — reviewed additive migration draft.
  Regenerate/verify with drizzle-kit and journal it before staging.
- `server/wave1-router.ts` — tRPC `wave1.*`: overview, area, checkout,
  give, grantAgent, ledger, audit. Wired in `server/routers.ts`.
- `client/src/components/Wave1LiveScreens.tsx` — all 8 Wave 1 areas wired
  to `wave1.overview`, checkout/give mutations, loading/empty/error/
  success states, SkyPrimitives, simulation trust labels, a11y labels.

## Honest limits

- Server repository is in-memory: state resets on restart. The UI says so.
  Durable persistence requires the Drizzle-backed repository in staging
  (same interface), after Skyler approves hosting/domain/budget, plus a
  backup/restore drill before any migration runs anywhere real.
- Demo user is a fixed simulation identity; per-user auth scoping is the
  staging follow-up (protected mutations already require a signed-in user).
- Screen component is not yet routed in the app shell; mount
  `Wave1LiveScreens` on a Wave 1 route in the staging pass.
- Migration SQL is a draft until drizzle-kit generates/journals it against
  the schema; it has not been executed anywhere.
