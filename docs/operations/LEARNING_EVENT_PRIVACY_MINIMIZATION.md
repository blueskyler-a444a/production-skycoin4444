# Sprint 599 — learning-event privacy minimization

## Change
Public activity messages for Sky School lesson and quiz events now use generic
learner wording rather than a username or profile name. The event still retains
its internal user association for account-specific XP and quest processing, but
the public-facing message does not identify the learner or include lesson
content, quiz answers, scores, or tutor prompts.

## Boundaries
This change minimizes public activity-feed disclosure; it does not delete
existing historical event rows or change account-level progress/quiz records.
Those records remain associated with the account for learning functionality.
A separate retention/deletion policy is required before promising deletion or
a retention period.

## Verification
Unit tests cover generic wording for lesson and quiz events, absence of
identity/answer content, and unchanged handling for unrelated activity types.
CI, review, and deployment remain separate requirements.
