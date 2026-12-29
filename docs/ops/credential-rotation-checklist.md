# Credential rotation checklist (owner action)

This checklist is for the owner. Do not paste secret values into chat, tickets, or git.

The cleaned repository no longer contains the original archive credentials, but `LAUNCH_READINESS.md` recorded that database credentials, an OpenAI key, and Stripe test credentials appeared in `.project-config.json` and `PRODUCTION_DEPLOYMENT.md`. A Resend key was also pasted in chat. Treat every previously exposed value as compromised until rotated.

## Rotate now

1. **Database password**
   - Create a new MySQL password for staging and production.
   - Update Railway `DATABASE_URL` on `skycoin4444-web` in both projects.
   - Restart the web service and confirm `/api/ready` is healthy.
   - Revoke the old password.

2. **OpenAI / LLM provider key**
   - Revoke the exposed OpenAI key in the provider dashboard.
   - Issue a new key and store it only in Railway (`BUILT_IN_FORGE_API_KEY` or the active provider variable).
   - Confirm HOPE AI still answers, then delete the old key.

3. **Stripe test keys**
   - Roll the Stripe test secret and publishable keys.
   - Update Railway `STRIPE_SECRET_KEY` and `VITE_STRIPE_PUBLISHABLE_KEY`.
   - Keep live keys unused. Super Shop checkout is TEST-mode only.

4. **Git / AWS credentials**
   - Rotate any GitHub personal access tokens, deploy keys, and AWS/S3 access keys that were in the original project configuration.
   - Update Railway `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` if those keys changed.
   - Review GitHub deploy keys and Railway GitHub app access.

5. **Resend key pasted in chat**
   - Revoke the Resend API key that was pasted in chat.
   - Create a new key and set `RESEND_API_KEY` only in Railway.
   - Confirm password-reset / verification mail still sends on production.

## After rotation

- Confirm gitleaks CI is green on `main`.
- Confirm no `.env` file is committed.
- Record the rotation date in the release evidence register. Do not record secret values.
