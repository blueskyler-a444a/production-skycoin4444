# Mainnet Readiness (NOT Launch) + AI Upgrades — Skycoin4444

## Mainnet readiness only
This is a readiness board, not a launch. **Fail-closed:** the default gate
board evaluates to NOT ready. Mainnet requires every gate passed **with
evidence** plus Skyler's explicit written approval.

Gates: independent contract audit + re-audit; penetration test; contract
hardening (reentrancy/access control/upgradeability, pause + circuit
breakers, invariant/fuzz tests); multisig (e.g. 3-of-5, no single-key
control); ≥24h timelock on admin/treasury actions; key management
(HSM/hardware keys, rotation, revocation, break-glass rehearsal); incident
response (pause authority, comms templates, tabletop exercise); legal
counsel on token/securities, consumer protection, charity, tax, privacy;
custody decision (self-custody default) + verified accounting; on-chain/app
monitoring, alerting, anomaly detection, status page; phased launch runbook
(testnet rehearsal → paused deploy → allowlisted pilot with low caps →
gradual limits ramp → abort/rollback criteria).

## AI upgrades
- **HOPE memory consent:** off by default per category (preferences,
  conversations, agent sharing); always exportable and deletable.
- **Research with sources:** every claim carries sources + confidence;
  unsourced claims fail validation.
- **Document analysis contract:** summary, key points, risks, action items,
  sensitive-data flag.
- **Voice/multimodal:** text/voice/image/document in, text/voice out; voice
  consent required; no biometric identification of people, ever.
- **On-device routing:** sensitive data stays on device (degrading model
  size rather than leaking to cloud); low-complexity tasks run on-device;
  cloud only for complex tasks with consent + metering.
- **Specialist agents:** HOPE concierge, marketplace curator, moderation
  assistant, school tutor, charity auditor, paper-trading analyst, chess
  coach, live commentator — always disclosed as AI agents, receipts chained
  (see blockchain-upgrades), natural voices with anti-repetition checks,
  human cadence, no impersonation, no spam bursts.
- **Evaluation harness:** quality/safety/cost/honesty cases; ship gate =
  ≥95% pass and zero safety violations. Seed cases cover simulation honesty,
  no pumping, no gambling, sourced research, cost metering.

Code: `shared/mainnet-ai-upgrades.ts` + tests. Sepolia/simulated only;
nothing deployed, launched, custodied, or merged without Skyler.
