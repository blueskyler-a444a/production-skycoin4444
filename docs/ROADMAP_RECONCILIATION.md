# External Roadmap Reconciliation

Skyler pasted an external SKYCOIN4444 roadmap. This document maps it
onto locked scope (SCOPE_LOCK.md) without duplicating areas.
Machine-readable mapping: `shared/roadmap-reconciliation.ts`
(`ROADMAP_RECONCILIATION`, tested).

**Status honesty:** implemented ≠ tested ≠ deployed ≠ operational.
Nothing in this repo is deployed or operational yet; UI existing
never counts as complete. Domain logic below is implemented+tested;
transport/frontend/persistence remain phased per area.

## Execution order (adopted)
- **Critical:** messaging, auth/identity, admin/operator console,
  infrastructure.
- **High:** social, HOPE, education (+language exchange), SkyLive,
  marketplace.
- **Medium:** gaming, creator/publishing.
- **Restricted:** digital finance/blockchain — testnet/simulated only
  until audited + legal gate (LEGAL_COMPLIANCE_ROADMAP.md).

## Mapping summary
Already covered by locked areas: SkyChat core (presence, E2E ratchet,
media design), social profiles/discovery, HOPE AI, Sky School,
marketplace orders/refunds/fulfillment, gaming, charity, identity
(email+PGP, recovery, sessions, MFA design), creator/publishing,
notifications/discovery, APIs/DB optimization design, backup/DR design.

Genuinely new (added to waves, logic implemented+tested):
- **Voice/video calls** — Wave 3 (WebRTC design; consent + recording
  notice rules; E2E where properly implemented, never claimed early).
- **Stories** — Wave 2 (24h expiry logic shipped).
- **SkyLive** — Wave 2 (streaming rooms, audience chat, creator
  channels, labeled agent moderation, human-approved bans).
- **Language exchange** — Wave 2 (reciprocal matching with
  personhood, study groups, certificates only when earned/verified).
- **Supplier dashboards + commission accounting** — Wave 2
  (fulfilled-only commission, refunds reverse it, simulated credits).
- **Operator Console** — Wave 1 (users, moderation/appeal queues,
  feature switches, audit-chain validity, component health; every
  operator action audit-logged with a named human).
- **Redis/background jobs** — Wave 2 (queue logic with backoff +
  dead-letter shipped; Redis/BullMQ transport phased).
- **Low-power mode** — Wave 2 (battery/user toggle; reduced
  animation/polling; safety and approvals never degraded).

Restricted: blockchain/digital finance stays testnet/simulated,
audited-design only, behind the legal gate. No mainnet, custody,
payouts, or price/return claims — unchanged by this roadmap.
