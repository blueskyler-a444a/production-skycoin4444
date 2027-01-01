# Wave 1 persistence: staging verification plan

Status: **not deployed, not durable yet.** The Wave 1 router runs on the
in-memory repository (state resets on restart, overview reports
`durable: false`) until every step below is done in staging. Simulated
credits only; no production database, payments, custody, minting, or
mainnet is involved at any step.

## Why the migration is manual

`drizzle/manual/0058_wave1_persistence.sql` is deliberately **not**
journaled and `drizzle/schema-wave1.ts` is deliberately **not**
registered in `drizzle.config.ts`. When PR #273 journaled it, CI's
migrate step failed; bisecting isolated the auto-apply as the cause.
Do not re-journal it or register the schema until the staging
verification below passes and the CI migrate path is understood.

## What shipped in code (this increment)

- Per-user scoping: authenticated users get ledger namespace
  `user:<id>`; unauthenticated public reads see the shared
  `demo-skyler` namespace; mutations require auth, so the demo ledger
  is read-only. Idempotency keys are user-prefixed in the router and
  user-scoped in both repository implementations.
- `DrizzlePersistenceRepository`
  (`server/wave1-drizzle-repository.ts`) implements the same
  `PersistenceRepository` interface over the Wave 1 tables:
  transactional checkout (replay check, balance check, ledger rows,
  entitlements, receipt in one transaction), atomic conditional grant
  spends (cap/revocation/expiry enforced in the UPDATE), hash-chained
  receipts with exact-text payloads, versioned snapshots.
- Fail-closed selection (`selectPersistenceMode`): Drizzle is used
  only when `WAVE1_PERSISTENCE=drizzle`, `DATABASE_URL` is set, and
  `WAVE1_MIGRATION_VERIFIED=true`. Otherwise the router stays
  in-memory and the overview says why.

## Staging verification checklist (Skyler gates first)

Hosting, domain, and budget are Skyler decisions; nothing below starts
until a staging environment exists.

1. Provision staging MySQL; take a backup/snapshot; rehearse restore.
2. Apply `drizzle/manual/0058_wave1_persistence.sql` by hand against
   staging only. Confirm all six `wave1_*` tables and indexes exist.
3. Set `WAVE1_PERSISTENCE=drizzle` and `WAVE1_MIGRATION_VERIFIED=true`
   in staging only. Confirm `wave1.overview` reports
   `persistenceMode: "drizzle"`, `durable: true`.
4. Exercise as two different authenticated users: welcome seed,
   checkout, charity give, agent grant. Confirm balances/ledgers are
   isolated, idempotent replays are no-ops, `wave1.audit` is empty,
   and state survives a server restart.
5. Confirm the unauthenticated overview still shows the demo scope and
   cannot mutate.
6. Only after 1–5 pass: decide whether to journal the migration and
   register `schema-wave1.ts` in `drizzle.config.ts`, with CI migrate
   green as the gate. Production remains a separate explicit approval
   with backup/restore drill, legal review, and security audit.

## Rollback

Unset `WAVE1_PERSISTENCE` (or set it to anything but `drizzle`): the
router returns to in-memory simulation immediately. The additive
`wave1_*` tables can be dropped in staging; no existing table is
altered by the manual migration.
