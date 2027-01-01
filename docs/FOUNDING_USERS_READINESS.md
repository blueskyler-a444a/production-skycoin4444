# Founding-User Readiness (real-users push)

Status: logic ready for staging. Nothing deployed, no real personal data
collected, no payments/custody/minting/mainnet. Legal drafts are
placeholders for counsel — **not legal advice**.

## What is built (`shared/founding-users.ts`, router `foundingUsers.*`)

- **Waitlist / invites** — opaque pseudonym handles only (emails/phones
  rejected as handles), interest labels, consent flag (contact details are
  never stored in this module). Three waves (50 / 250 / 1000) admit in join
  order when open; overflow waits; nobody is promised a spot. Invites are
  single-use and expire (14-day TTL default).
- **Onboarding funnel** — aggregate step counts only
  (landed → waitlisted → invited → account → HOPE intro → first quest →
  first post/lesson → day-7 return). Cells under 5 are suppressed
  (k-anonymity), conversions only from unsuppressed cells, no identifiers.
- **Feedback / support intake** — categories, severity 1–4 with SLAs
  (4h / 24h / 72h / 168h), automatic redaction of emails, phones,
  secret-looking tokens and wallet addresses before queueing, dedupe,
  severity-first priority queue.
- **Moderation / appeals** — report reasons with severity + SLA, suggested
  action ladder (hide → warn → limit → suspend → ban). Agents may
  hide/warn/limit; **suspend/ban always require a human decision with
  recorded approval** — agents cannot final-ban. Appeals: 30-day window,
  72h SLA, reviewer must differ from the original decider.
- **Terms / privacy draft placeholders** — section checklists marked
  `[COUNSEL]`, acceptance-record shape (version + day offset + opaque
  handle). Counsel review required before any real user is bound by them.
  See `docs/TERMS_PRIVACY_DRAFT_PLACEHOLDERS.md`.
- **Abuse rate limits** — per-action caps (waitlist join, invite redeem,
  feedback, reports, appeals) with pure token-bucket checks and
  retry-after.
- **Accessibility / mobile** — screen contracts audited for ≥44px touch
  targets, WCAG AA contrast (≥4.5), labels, reduced motion, large text,
  zero horizontal overflow, visible focus.

## Honest limits / next gates

1. Router procedures validate/compute only; they **do not persist** intake.
   Real storage waits for staging (hosting/domain/budget = Skyler) plus
   counsel-reviewed terms/privacy.
2. Waitlist contact flow (how invited people are reached) is deliberately
   outside this module until privacy review decides what may be stored.
3. Moderation queue is logic, not staffed operations: a human moderator
   rota and escalation path are needed before public launch.
4. Funnel counts must be fed by aggregate counters in staging, never by
   per-user event tracking added ad hoc.
