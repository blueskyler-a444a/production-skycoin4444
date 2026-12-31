# Sprint 749: protect aggregate LLM usage counters from overflow

## Changes

The in-process LLM token usage recorder now calculates all next totals before changing any counters. If a provider-supplied value is invalid or any cumulative total / record count would exceed JavaScript's safe-integer range, the entire usage record is rejected and no partial counters are updated.

The recorder returns a boolean indicating whether the usage record was accepted. Existing call sites may ignore the result.

## Limitations

Counters remain process-local diagnostics. This is not durable billing, customer metering, or a cross-instance aggregate.

## Verification

Run `npx vitest run server/_core/llm-stats.test.ts`, `npm run check`, and full CI before merge.
