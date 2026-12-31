# Sprint 570 — Redact credentials from Sky School tutor prompts

## Implementation
- Added pre-provider redaction for common private-key PEM/PGP blocks, labeled seed/recovery phrases, and common password/API-key/access-token/secret assignments.
- Applied redaction to learner input before it is included in the Sky School tutor model request.
- Added regression tests confirming example private material and credential values do not remain in the provider-bound prompt string.

## Verification
- CI must pass before this sprint is counted complete.

## Limitations
- Pattern-based redaction is defense in depth, not a guarantee that every secret format can be detected.
- Users should never paste private keys, seed phrases, passwords, or live credentials into the tutor.
- No production deployment or provider configuration change is included.
