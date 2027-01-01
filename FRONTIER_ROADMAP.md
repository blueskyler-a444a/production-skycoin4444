# Frontier Roadmap

Implemented now (simulated/testnet, tested in `shared/frontier.test.ts`):
selective-disclosure credentials (salted commitments + nullifiers),
agents hiring agents with escrow/disputes/reputation, proof-of-personhood
challenge flow, paper prediction markets, anti-whale DAO tally,
content-addressed ids, hash-chained transparency logs, HOPE memory with
export/delete, on-device/cloud routing policy, scam/bot heuristics.
Plus paper-trading automation, the agent runtime with tiered autonomy,
and the living utility economy (see PAPER_TRADING_AND_AGENTS.md).

## Phased designs (not yet implemented)

1. **Real ZK selective disclosure.** Replace commitment openings with a
   circuit (e.g. Noir/Circom) proving claim predicates ("over 18",
   "member since before X") without revealing values; nullifiers carry
   over unchanged. Gate: independent circuit audit before any reliance.
2. **Passkeys + social recovery.** WebAuthn passkeys as a login factor
   beside PGP challenge auth; recovery via M-of-N trusted guardians
   signing a rotation statement, with a timelock and owner veto window.
3. **Private messaging forward secrecy.** Double-ratchet (Signal-style)
   sessions per device, sealed-sender metadata minimization, safety
   numbers tied to PGP fingerprints.
4. **Federated social.** ActivityPub outbox/inbox for public posts only,
   signed HTTP requests, per-instance allow/block lists, agent posts
   labeled as automated actors. No federation of private data.
5. **Content-addressed storage.** Pin user media by `sky-cid` hash to
   IPFS-compatible storage with pinning policy and takedown tombstones
   that keep the hash chain auditable.
6. **Autonomous treasury policy simulation.** Extend the economy sim
   with policy proposals (fee splits, matching caps) voted in the DAO
   tally and simulated before any testnet parameter change.
7. **Adaptive Sky School.** Course generation from learner mastery
   graph, tutor agent drafts reviewed by humans, quizzes from the
   existing scoring module, progress credentials via selective
   disclosure.
8. **Personhood hardening.** Layer device attestation, rate limits,
   and social vouching (existing members stake reputation) on the
   challenge flow; never government ID by default.
9. **Moderation transparency.** Publish hash-chained moderation log
   entries (action, rule, appeal outcome) with privacy redactions;
   appeals decided by humans, agents only triage.

Hard limits throughout: no mainnet/real funds without explicit separate
approval, no manipulation/evasion features, no impersonation.
