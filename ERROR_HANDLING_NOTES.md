# Error handling notes (Sprint 46)

- Use the structured logger in `server/_core/structured-log.ts` for new server-side logging.
- It redacts fields matching password/secret/token/key/authorization/cookie.
- Prefer fail-closed responses for external calls and financial paths.
- Client error boundaries should catch render errors and show a non-sensitive message.
- Do not log full request bodies that may contain credentials.
