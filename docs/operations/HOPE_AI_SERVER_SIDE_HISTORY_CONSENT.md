# Sprint 747: server-side HOPE AI history consent

## Behavior

The protected history-read and history-write procedures now require an explicit `consent: true` field. Omitting consent or sending any value other than literal `true` fails Zod input validation before the database helper is called.

The HOPE AI page sends this assertion only when the user has enabled the session-level “Chat saving” control. History reads remain disabled until that control is enabled; user and assistant message writes are gated by the same local consent state.

## Limitations

The assertion records the user's explicit choice for each request; it is not a durable consent ledger and does not prove that a user understood a privacy notice. Consent resets on page reload as before. This does not implement account-wide history deletion or backup/log erasure.

## Verification

Run `npm run hope-ai:privacy:test`, `npm run check`, and full CI before merge.
