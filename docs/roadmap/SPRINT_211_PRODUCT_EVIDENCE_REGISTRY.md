# Sprint 211 — Product evidence registry

## Goal
Create a consistent way to distinguish verified project capabilities from planned, experimental, unverified, or unavailable capabilities. This is a documentation and governance sprint; it does not claim that the website or any feature is currently working.

## Status vocabulary
Use these labels in roadmap notes, release notes, and public-facing project descriptions:
- **Verified** — supported by current, reproducible evidence with date, environment, and reviewer.
- **Implemented, unverified** — code is present, but runtime behavior or acceptance criteria have not been demonstrated.
- **Experimental** — intentionally incomplete or subject to change; not relied on for critical workflows.
- **Planned** — proposed work not yet implemented.
- **Unavailable** — intentionally disabled, not deployed, or not accessible.
- **Blocked** — progress depends on a named prerequisite, decision, or external service.

## Evidence record fields
Every claim about a capability should record:
1. Capability name and user-facing description.
2. Status label and last-reviewed date.
3. Repository path, commit, and associated PR when applicable.
4. Exact test command and environment.
5. Test result, including failures and skipped checks.
6. Runtime evidence for any claim that a deployed service works.
7. Known limitations, dependencies, and unresolved risks.
8. Reviewer or responsible owner.

## Rules
- A passing unit test does not prove deployment or end-to-end availability.
- HTTP 200 alone does not prove correct business behavior or safe operation.
- Code presence does not prove that a feature is enabled, accessible, secure, or production-ready.
- Screenshots and marketing copy are not substitutes for test or runtime evidence.
- Never publish secrets, personal data, internal IDs, or sensitive operational details in evidence records.
- If evidence expires after a relevant code/configuration change, downgrade the claim until reverified.

## Deliverable
A reusable evidence-record template and status vocabulary for future sprint reports. No application code, API routes, database changes, CI changes, or production configuration are introduced.

## Verification
Documentation-only sprint. No tests were run and no live services or databases were touched.

## Next dependency
Sprint 212: map public feature claims to repository, test, and runtime evidence.
