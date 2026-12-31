# Incident Severity and Escalation Policy

**Status:** Proposed policy for owner review  
**Scope:** SKYCOIN4444 production and staging services, data stores, authentication, HOPE AI, marketplace, community features, and supporting infrastructure.

This document defines a consistent way to classify and escalate incidents. It does not establish staffed on-call coverage, guarantee response times, or prove that any alerting integration is configured. The service owner must approve operational owners, contact paths, and any target times before this policy is treated as active.

## 1. Classification principles

- Classify by actual or reasonably suspected user, security, data, and service impact—not by how alarming an alert looks.
- Use the highest severity whose impact criteria are met.
- If impact is uncertain and could plausibly be severe, start at the higher plausible level while gathering evidence; record the uncertainty.
- Reassess when scope, duration, exposure, or recovery status changes.
- Record facts separately from hypotheses. Do not put secrets, private keys, tokens, or unnecessary personal data in incident records.
- Severity is an operational coordination label, not a statement about legal breach status or financial loss.

## 2. Severity levels

| Level | Impact guidance | Examples | Coordination guidance |
|---|---|---|---|
| **SEV1 — Critical** | Broad or catastrophic production impact; confirmed or strongly suspected compromise of privileged access or sensitive data; unsafe behavior with credible widespread harm; core service unavailable for a substantial user population. | Confirmed unauthorized access to production credentials; widespread exposure of private user data; production authentication or core platform outage affecting most users with no safe workaround. | Notify the service owner and security/incident lead immediately through the approved emergency channel. Establish incident command, preserve evidence, consider containment before restoration, and provide updates through an approved status channel. |
| **SEV2 — High** | Major production capability impaired for many users, or a significant security/privacy risk that is contained but not resolved. | HOPE AI unavailable to a large share of users; marketplace ordering disabled; elevated authentication failures; suspected data exposure with scope still being established. | Escalate promptly to the service owner and relevant technical/security owner. Assign an incident lead, track mitigation and user impact, and reassess frequently. |
| **SEV3 — Moderate** | Limited feature or user-group impact; workaround exists; no indication of broad sensitive-data exposure or systemic compromise. | One non-core feature degraded; intermittent errors isolated to a subset of users; staging-only outage that blocks planned validation. | Assign an accountable owner, document workaround and next action, and escalate if impact expands or the workaround fails. |
| **SEV4 — Low** | Minor defect, cosmetic issue, low-risk degradation, or informational event with negligible current user impact. | Copy/layout defect; isolated non-blocking warning; documentation issue. | Track through the normal backlog or maintenance process. Promote severity if user, security, or service impact increases. |

## 3. Escalation roles

The project owner must map these roles to named people and verified contact methods before operational adoption.

- **Incident lead:** Coordinates response, maintains the timeline, confirms severity, assigns actions, and manages handoffs.
- **Service owner:** Makes service-level tradeoffs, approves customer-facing communications, and coordinates recovery priorities.
- **Technical responder:** Investigates the affected service, validates hypotheses, implements approved mitigations, and records evidence.
- **Security/privacy lead:** Leads suspected credential compromise, unauthorized access, or personal-data exposure; coordinates evidence preservation and any required specialist/legal review.
- **Communications owner:** Prepares accurate internal and user-facing updates using confirmed facts and approved channels.

One person may temporarily hold multiple roles in a small team, but the incident record should state who is acting in each capacity. Do not assume a role is staffed merely because it is named here.

## 4. Escalation and reassessment

1. Create an incident record using `scripts/incident-record.mjs` and the schema documented in Sprint 514.
2. Record detection time, affected services, known impact, evidence, uncertainty, and the initial severity.
3. Assign an incident lead and the relevant service/technical owner. For suspected security or privacy incidents, involve the security/privacy lead.
4. For SEV1/SEV2, use the approved emergency escalation route once one has been configured and verified. Do not rely on an untested channel.
5. Reassess severity when new evidence changes the affected population, data sensitivity, service criticality, duration, or availability of a safe workaround.
6. Record each severity change in the timeline, including timestamp, reason, evidence, and approving role.
7. De-escalate only when the impact criteria for the current level are no longer met and the incident lead records the supporting evidence.
8. Resolve or close only when the recovery criteria in the incident record are met; retain follow-up actions with an owner and due date.

## 5. Proposed response targets — owner approval required

The following are planning suggestions, not current service commitments or evidence of 24/7 staffing. Replace or approve them only after confirming team capacity and notification tooling.

| Severity | Suggested acknowledgement target | Suggested update cadence while active |
|---|---:|---:|
| SEV1 | 15 minutes | 30 minutes |
| SEV2 | 1 hour | 2 hours |
| SEV3 | 1 business day | Daily while materially active |
| SEV4 | Normal backlog triage | At status change |

If the project cannot meet a suggested target, document the actual coverage model rather than implying a guarantee.

## 6. Security and privacy handling

- Treat suspected credential leakage as potentially high severity until access and exposure are assessed.
- Revoke or rotate exposed credentials using the provider's approved process; never paste the secret into the incident record or repository.
- Preserve relevant logs and timestamps while limiting access to responders who need them.
- Do not reproduce private keys, authentication tokens, payment details, or unnecessary personal data in tickets, commits, screenshots, or public updates.
- Do not declare a privacy incident legally reportable or non-reportable based only on this policy; route the facts to the appropriate qualified reviewer.

## 7. Recovery and closure

Before marking an incident resolved, record the mitigation or fix, the evidence that service has recovered, remaining risks, and any monitoring period required by the service owner. Before closing, ensure follow-up actions have accountable owners and due dates, or explicitly document why none are needed. A successful health check alone does not prove that data integrity, security, or all user workflows have recovered.

## 8. Adoption checklist

- [ ] Service owner approves this policy and assigns named role holders.
- [ ] Emergency and ordinary escalation channels are configured and tested.
- [ ] Any acknowledgement/update targets are approved against actual coverage.
- [ ] Production services and their criticality are documented.
- [ ] Incident records are access-controlled and do not contain secrets.
- [ ] A tabletop exercise validates severity assignment, handoff, communication, and recovery.
- [ ] Review the policy after a significant incident and at a regular owner-defined interval.

## 9. Limitations

This policy is documentation only. It does not configure paging, Sentry, monitoring, status pages, access controls, backups, incident ticketing, or automated escalation. It does not independently verify production health or incident facts.
