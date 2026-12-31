# Sprint 743: HOPE AI aggregate token usage accounting

## Behavior
Validated provider usage counters are aggregated in process memory as prompt, completion, and total token totals, plus a count of usage-bearing responses. Invalid or unsafe counters are ignored defensively.

## Privacy and limitations
The counters do not retain prompts, completions, user identifiers, provider response bodies, or per-request records. They are process-local and reset on restart; they are not durable billing records and must not be used as an invoice or customer charge source. Multi-instance totals are not combined.

## Verification
Run the focused unit test and repository CI before merge:
- `npx vitest run server/_core/llm-stats.test.ts`
- `npm run check`
