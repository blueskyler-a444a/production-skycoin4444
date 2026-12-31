# Sprint 311 — Reproducible LOC audit

## Deliverable
A dependency-free Node.js utility, `scripts/loc-audit.mjs`, audits files known to Git via `git ls-files`. It reports file counts and physical, nonblank, and blank line totals by category, plus excluded-file counters. JSON output includes the Git commit SHA and generation timestamp.

## Run
```sh
node scripts/loc-audit.mjs
node scripts/loc-audit.mjs --json
node --test scripts/loc-audit.test.mjs
```

## Counting policy
- Scope: tracked repository files only; untracked files are intentionally excluded.
- Source: recognized source-code extensions.
- Tests: test/spec files and conventional test directories, reported separately.
- Documentation and configuration: separate categories.
- Excluded: dependency/vendor/build directories, generated/minified assets, source maps, lockfiles, and common binary formats.
- Unknown readable text files: reported as `other`.
- Physical lines exclude the synthetic trailing empty segment after a final newline. Blank lines are whitespace-only lines. Nonblank + blank = physical.
- This is a transparent physical-line inventory, not a semantic SLOC parser. It does not strip comments, and extension classification is heuristic.
- Symlinks and unreadable files are counted as skipped. Binary content detected by NUL byte is excluded.
- No dependencies are installed and no network or database access is performed.

## Baseline status
No numeric repository total is asserted in this documentation because the audit has not been run against a checked-out repository in this execution. Run it from the target commit and retain the JSON output with that commit SHA. Review the categories and exclusions before publishing a baseline.

## Interpretation
LOC is not a proxy for productivity, quality, security, maintainability, market value, or production readiness. Use it alongside tests, defect trends, module complexity, change frequency, and human review. Do not compare totals unless commit scope and counting rules match.

## Sprint 311 verification
- Added unit tests for line-ending behavior and representative classification rules.
- Local execution was not available in this GitHub-only authoring step; run the commands above in CI or a local checkout before treating results as verified.
