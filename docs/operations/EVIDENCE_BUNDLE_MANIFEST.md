# Sprint 520 — Evidence bundle manifest

**Status:** Proposed implementation; CI and independent review pending.

## Purpose

Provide a machine-readable index for release and incident evidence. Each item records a stable ID, safe relative path, media type, source reference, SHA-256 digest, and information classification.

## Validation

```sh
node --test scripts/evidence-manifest.test.mjs
node scripts/evidence-manifest.mjs ./evidence-manifest.json
```

The validator checks metadata shape and path safety. It does not read referenced files, calculate or compare hashes, prove source authenticity, or establish that an artifact supports a claim. Hash verification must be performed by a separate trusted process.

## Handling

- Store only approved evidence in the bundle.
- Do not include credentials, private keys, session tokens, payment data, or unnecessary personal information.
- Treat `restricted` items as access-controlled; do not publish them in public release artifacts.
- Use immutable or access-controlled storage for evidence requiring retention.
- A valid manifest is not release approval and does not authorize production changes.
