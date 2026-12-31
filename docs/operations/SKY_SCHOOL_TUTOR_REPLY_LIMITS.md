# Sprint 569 — Bounded Sky School tutor replies

## Implementation
- Added a shared output guard for model-generated Sky School tutor replies.
- Accepts only non-empty strings, trims whitespace, removes NUL characters, and caps output at 1,200 characters.
- Truncates at a word boundary when practical and marks clipped output with an ellipsis.
- Uses the existing grounded offline fallback when provider output is empty or has an invalid shape.

## Verification
- Added tests for whitespace normalization, invalid/empty values, maximum length, and clipping marker.
- CI must pass before this sprint is counted complete.

## Scope
- Does not change provider selection, billing, lesson content, or production configuration.
- No deployment is included.
