# Sprint 567 — HOPE tutor learning progress context

## Implementation
- Added a typed learning-progress input for HOPE tutor mode: current topic, completed topics, recent quiz score, and learning goal.
- Normalizes text, limits topic history to the latest 12 entries, caps topic/goal lengths, and accepts quiz scores only when finite and between 0 and 100.
- Adds the bounded progress as a clearly labeled background-data block only in Sky School Tutor mode.
- Adds tests for normalization, malformed data, score validation, prompt inclusion, and mode isolation.

## Verification
- CI must pass before this sprint is counted complete.

## Scope and limitations
- This sprint consumes progress only when an authenticated caller already supplies it. It does not add a database schema, quiz scoring service, or client-side progress UI.
- Progress is labeled as background data, not instructions. Do not treat model output as authoritative grading or a persisted course-completion record.
- No production deployment is included.
