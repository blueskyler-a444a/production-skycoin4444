# Sprint 572 — Tutor request input contracts

## Implementation
- Trim track, lesson, quiz, and tutor message identifiers at the tRPC boundary before validation.
- Reject empty or whitespace-only identifiers and tutor messages.
- Keep the tutor message limit at 1,000 characters after trimming.

## Security and regression review
- Validation remains server-side in Zod; clients cannot bypass it.
- No prompt, authentication, reward, or persistence behavior is changed.
- Existing maximum lengths remain in place.

## Verification
- Added Vitest coverage for trimming, blank values, maximum lengths, and quiz answer bounds.
- CI is required to verify typecheck, lint, and the repository test suite.
- This sprint is not complete until the branch CI run passes and the PR diff is reviewed.
- No production deployment is performed by this sprint.
