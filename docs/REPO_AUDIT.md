# Repo Audit Snapshot (2026-12-31, read-only)

Counts measured from the local clone at main @ 3f929f9 plus the
stacked PR branches. Verify-only: nothing deployed or mutated.

- Server: ~844 TS files; ~620 `router({` occurrences (many small
  engine/router modules — consolidation opportunity, Wave 1 audit).
- Client: ~666 TSX files.
- Shared domain: 121 TS files, 17 test files (128 tests passing in
  shared/ after this stack; baseline was 78).
- Database: 53 Drizzle migrations; ~411 named MySQL tables across
  schema files (table/module map generation is a Phase 1 backlog item).
- Static script tests: 141 files; suite 486 pass / 0 fail / 49 skipped.
- E2E: 1 smoke spec — Wave 1 journey coverage is a backlog item.
- Full test suite baseline (pre-stack): 4,838 pass / 81 fail,
  failures DB/JWT-env dependent (CI provides MySQL + JWT_SECRET).

## Risks / findings
- Module sprawl: hundreds of engine files; route/API/table map needed
  before refactors. Do not bulk-delete without usage evidence.
- Process-local state for paper/agent/shop/super-app modules;
  persistence design in docs/company/PRODUCTION_PATH.md.
- Finance/Web3 surfaces exist in repo history; restricted boundary
  per SCOPE_LOCK.md until audited.
