# Sprint 753: normalize HOPE AI inference signals

## Changes

The emotional-state inference path now clamps finite numeric inputs to documented operational ranges and discards NaN / infinite values. Sentiment history is limited to the latest 12 finite scores, each clamped to [-1, 1]. Invalid preferred-tone values are discarded.

This prevents malformed signal data from producing invalid confidence / energy calculations or disproportionate scoring.

## Scope

This is defensive input normalization for the inference function. It does not validate the origin or consent basis of behavioral signals, nor does it change which signal sources the application collects.

## Verification

Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.
