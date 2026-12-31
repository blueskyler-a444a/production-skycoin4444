# Sprint 750: safe HOPE AI provider failure logging

## Changes

The HOPE AI response engine no longer writes provider-controlled exception messages to application logs. On provider failure it emits one fixed warning and returns the existing mode-specific fallback response.

A regression test injects a fake secret into a provider exception and verifies that neither warning nor error logs contain it.

## Limitations

This removes exception detail from this catch path. It does not audit every logger in the application or alter external provider-side logging.

## Verification

Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.
