# Sprint 751: secure HOPE AI guest trial cookies

Production guest-trial cookies now set the `Secure` attribute when `NODE_ENV=production`, while retaining HttpOnly, SameSite=Lax, the root path, and the existing 24-hour lifetime. Non-production environments preserve HTTP localhost compatibility.

A regression test verifies the production cookie options.

## Verification

Run `npx vitest run server/hope-ai-guest-trial.test.ts`, `npm run check`, and full CI before merge.
