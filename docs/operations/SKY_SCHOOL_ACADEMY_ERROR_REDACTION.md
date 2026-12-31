# Sprint 597 — Sky School academy error redaction

## Change
The shared tRPC error formatter now replaces internal or unrecognized errors from
`skySchoolAcademy.*` procedures with a stable, user-safe message. Safe,
actionable validation and authorization errors retain their existing messages.
The formatter does not alter error codes, HTTP status, or unrelated procedures.

## Security notes
- Database URLs, provider messages, stack details, and other internal exception
  text are not returned to Sky School clients for internal failures.
- Do not catch and silently convert configured database read failures to memory
  results; persistence failures must remain visible to operators through
  server-side monitoring.
- Tutor provider failures continue to use the existing deterministic offline
  fallback and do not return provider exception text.

## Verification
Unit coverage checks secret-like exception text, safe actionable errors, and
unknown-code fail-closed behavior. CI and deployment status must be recorded
separately; this sprint is not production-complete until the branch's workflow
passes and the change is reviewed and merged.
