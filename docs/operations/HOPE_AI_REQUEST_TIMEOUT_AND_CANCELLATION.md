# Sprint 740: HOPE AI request timeout and cancellation

## Behavior
- `invokeLLM` accepts an optional `AbortSignal` so a caller can cancel an in-flight provider request.
- The request deadline remains active when a caller signal is supplied. The effective signal combines caller cancellation with the 20-second request timeout.
- Aborted and timed-out requests are terminal for the retry loop; they are not retried as transient provider failures.
- Existing callers do not need to pass a signal and retain the built-in timeout behavior.

## Verification
The focused LLM unit suite covers propagation of caller cancellation, composition with the deadline signal, and the absence of retries after cancellation. Run `npm run test:pgp-llm` and `npm run check` before merge.

## Operational boundary
This change does not alter provider selection, secrets, deployment configuration, or production feature flags. It does not prove a production provider's timeout behavior; deployment verification remains a separate release task.
