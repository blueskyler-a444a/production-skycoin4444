# Sprint 9 — Dependency audit and continuous integration

## Delivered

- Added `scripts/dependency-audit.mjs` and `scripts/dependency-audit.test.mjs` to check that direct runtime, development, and optional dependencies are represented in the pnpm v9 importer with matching manifest specifiers.
- Added an explicit guard for the repository's pinned `pnpm@10.4.1` package manager and lockfile format.
- Added `pnpm deps:audit` and included the new tests in release/preflight regression commands.
- Added GitHub Actions CI for pull requests and pushes to `main`/`master`: dependency audit, frozen install, release regression tests, application tests, typecheck, and production build.
- Confirmed `.env` and build/dependency artifacts are ignored by `.gitignore`.

## Verification

- New dependency audit tests: 4/4 passed.
- Combined dependency-free regression suite: 41/41 passed.
- Live dependency audit correctly reports the unresolved `openpgp` importer entry.
- Attempted to bootstrap the pinned pnpm 10.4.1 with Corepack; the package registry lookup failed with `EAI_AGAIN registry.npmjs.org`. No lockfile entry was fabricated.

## Remaining blockers

- `openpgp` remains in `package.json` but absent from the `pnpm-lock.yaml` importer. The new CI workflow will stop at dependency audit/frozen install until this is reconciled with pnpm 10.4.1 in a network-enabled environment.
- No staging `.env` exists in this workspace; do not commit secrets.
- Because pnpm could not be downloaded and dependencies are not installed, the production build, full typecheck, full Vitest suite, live DB tests, and browser E2E remain unverified.
- PGP registration and financial features remain disabled.

## Release decision

Not production-launch ready. This sprint adds repeatable CI gates; it does not claim a successful clean install or build. Once registry access is restored, run `pnpm install --lockfile-only` (review all resulting lockfile changes), `pnpm install --frozen-lockfile`, then the full CI sequence.
