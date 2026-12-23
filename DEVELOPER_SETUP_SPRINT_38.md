# Developer setup notes (Sprint 38)

## Quick start
1. `pnpm install --frozen-lockfile`
2. `cp .env.example .env` and set DATABASE_URL + secrets
3. `pnpm dev`

## Quality checks
- `pnpm check` — TypeScript
- `pnpm test` — Vitest
- `pnpm release:gate:test` — static regression suite (now includes Sprint 22–37 tests)
- `pnpm build`

## Architecture
- Frontend: `client/` (React 19 + Vite + Tailwind)
- Backend: `server/` (Express + tRPC + Drizzle)
- Schema: `drizzle/schema.ts`
- Docs: numerous SPRINT_*.md and readiness files

Financial features remain disabled. See FINANCIAL_ARCHITECTURE_SPRINT_37.md.
