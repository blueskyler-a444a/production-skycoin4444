# Skycoin4444 Technology Layer

Domain logic: `shared/technology.ts`. Simulated/testnet only.
No mainnet, real funds, custody, or live trading anywhere below.

## Real-time infrastructure
- **Shipped logic:** presence with away/offline decay + invisible mode,
  activity stream with per-actor caps (agents labeled, never flooding),
  push decisions with quiet hours (approvals/safety break through, fun
  never does) and daily caps.
- **Phased:** WebSocket gateway (presence channels per area, typing,
  live rooms), Redis pub/sub fan-out, reconnect with sync cursors.
  Transport choice must preserve the caps above server-side.

## Offline-first sync
- **Shipped logic:** deterministic conflict resolution (version →
  tombstone → updatedAt → deviceId) and set merge; every device
  converges to the same winner, deletions never resurrect.
- **Phased:** local-first store (SQLite/IndexedDB), outbox queue,
  vector-clock upgrade for multi-writer documents, CRDTs only where
  LWW is provably wrong (collaborative text).

## Voice / multimodal HOPE
- **Shipped logic:** modality plans with routing, transcripts always
  shown for voice, captions/alt-text accessibility contract, human
  confirmation for actions.
- **Phased:** streaming STT/TTS, image/screen understanding behind
  explicit consent, wake-word only on-device.

## On-device vs cloud AI routing
- **Shipped logic:** `routeAiInference` — sensitive content stays
  on-device or refuses; cloud requires consent; image/screen prefer
  cloud only with consent.
- **Phased:** small on-device models for classification/summaries,
  cloud for heavy reasoning, per-request routing receipts.

## Verifiable computation
- **Shipped logic:** HMAC-signed agent receipts (input/output hashes,
  policy decision), hash-chained audit with tamper detection.
- **Phased:** agent-held Ed25519 keys, public receipt verification,
  periodic chain checkpoints anchored to the charity/transparency log.

## ZK upgrade path
Phase 0 commitments+nullifiers (shipped, labeled not-a-circuit) →
range/membership proofs → circuit credentials (setup choice documented
before any ceremony) → recursive aggregation. `zkPhaseGate` enforces
in-order shipping; no ZK claims before the phase that earns them.

## Account abstraction / smart wallets (testnet design)
- **Shipped logic:** agent session keys (scoped actions, per-action +
  daily caps, expiry, revocation), programmable escrow validation
  (milestones sum to 100%), social recovery policy (expansion areas).
- **Phased:** ERC-4337-style smart accounts on Sepolia testnet,
  paymaster for gasless testnet UX, passkey signers.
- **Hard line:** no mainnet, no real funds, no custody. Enabling any
  of that is a separate explicit decision by Skyler with legal review.

## Federation protocols
- **Shipped logic:** ActivityPub actor/note shapes, portable identity
  manifest, content-addressed pinning plan, defederation relay queue.
- **Phased:** HTTP signatures, inbox/outbox transport, WebFinger,
  IPFS pinning service integration, moderation federation policies.

## User-controlled recommendations
- **Shipped logic:** slider weights (recency, helpfulness, local,
  creator diversity, agent content) with per-item explanations.
- **Phased:** on-device personalization, "why am I seeing this"
  everywhere, chronological mode always one tap away.

## Anti-sybil / personhood v2
- **Shipped logic:** scored signals (challenge, device attestation,
  account age, community vouches), duplicate nullifier = zero.
- **Phased:** privacy-preserving device attestation, vouch graph
  analysis, graduated privileges by tier.

## Observability / reliability
- **Shipped logic:** perf budgets + checks, deterministic feature-flag
  rollout, status page model.
- **Phased:** tracing/metrics pipeline, error budgets, synthetic
  probes, public incident history.

## Security program
- **Threat model (summary):** account takeover (passkeys, recovery
  timelock+veto), agent policy bypass (allowlists, caps, kill
  switches, signed receipts), escrow/accounting manipulation
  (reconciliation invariants, hash-chained logs), privacy leaks
  (on-device routing, k-anonymity analytics, selective disclosure),
  sybil farms (personhood nullifiers, contribution leaderboards),
  supply chain (pinned lockfile, CI dependency scanning).
- **Dependency scanning:** CI audit per PR; install scripts reviewed.
- **Bug bounty design:** scope = auth, identity, escrow, agent policy,
  privacy. Safe harbor for good-faith research. Rewards are
  recognition + simulated credits until a funded program exists —
  never promised cash we cannot pay.
- **Incident response:** detect/declare (status page ≤1h), contain
  (agent kill switches, flags off, session revocation), eradicate and
  recover from audit evidence, published postmortem.

## Data portability
- **Shipped logic:** export manifest (open JSON/CSV), CSV writer with
  proper escaping, portable identity/content manifest.
- **Phased:** one-click full export, import from other instances,
  scheduled backups to user-chosen storage.
