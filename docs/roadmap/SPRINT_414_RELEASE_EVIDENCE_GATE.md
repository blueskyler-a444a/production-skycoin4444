# Sprint 414 — Fail-closed release evidence gate

## Scope
Add a dependency-free validator for a manually assembled JSON evidence record. The validator checks that build and test evidence refer to the same commit, that Sentry reports zero open critical errors, and that the production deployment points to that exact commit.

## Files
- `scripts/release-evidence-gate.mjs` — pure evidence validation plus a small JSON CLI.
- `scripts/release-evidence-gate.test.mjs` — Node built-in tests for success, mismatched commits, open critical errors, missing deployment, and malformed input.

## Run
```sh
node --test scripts/release-evidence-gate.test.mjs
node scripts/release-evidence-gate.mjs path/to/release-evidence.json
```

The CLI exits with status 1 when evidence is blocked and status 2 for usage or file/JSON errors. A successful result is named `eligible-for-human-review`, not approved or deployable.

## Required evidence fields
- `commitSha`
- `build` and `tests`: `status: "passed"`, matching `commitSha`, and a `runUrl`
- `sentry`: integer `openCriticalErrors: 0`, valid `checkedAt`, and `dashboardUrl`
- `deployment`: `environment: "production"`, `status: "succeeded"`, matching `commitSha`, and `url`

## Limitations and safety
This validates supplied fields only. It does not connect to CI, Sentry, GitHub, or the hosting provider; it cannot authenticate URLs or evidence; it does not run a build or tests; and it does not deploy or change production. The report must be reviewed by a human against the actual systems. Missing or mismatched evidence blocks eligibility.

No production status is asserted by this sprint. Tests were added but have not been executed in this GitHub authoring session.
