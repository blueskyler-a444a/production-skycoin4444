# Incident Response Runbook

**Status:** Proposed operational runbook — owner review required  
**Applies to:** SKYCOIN4444 production and staging services, databases, authentication, HOPE AI, marketplace, community features, and supporting infrastructure.  
**Related policy:** `docs/operations/INCIDENT_SEVERITY_AND_ESCALATION.md`  
**Incident record:** `scripts/incident-record.mjs`

This runbook provides a repeatable response process. It does not establish on-call coverage, configure monitoring or paging, authorize production changes, or replace provider-specific recovery procedures. Only an authorized service owner or delegate may approve production-impacting actions.

## 1. First response

1. Acknowledge the report and record when it was received.
2. Open an incident record. Include a concise summary, detection time, affected service(s), observed symptoms, known impact, and links to relevant evidence.
3. Assign an incident lead and technical responder. Add the service owner and, where security or privacy may be involved, the security/privacy lead.
4. Assign an initial SEV1–SEV4 using the severity policy. If the impact is uncertain but could be severe, use the higher plausible level and record the uncertainty.
5. Start a timestamped timeline. Record actions, observations, decisions, and the person or role responsible.
6. Use approved internal communication channels. Do not post unverified claims or sensitive evidence publicly.

## 2. Triage and investigation

Gather the minimum evidence needed to understand scope and impact:

- Which environment is affected: production, staging, or local development?
- Which user-facing capabilities and dependencies are affected?
- When did symptoms begin, and are they ongoing or intermittent?
- How many users or requests appear affected? State what is known and what remains unknown.
- Are data integrity, confidentiality, authentication, or authorization at risk?
- What changed recently (deployments, configuration, migrations, provider incidents)?
- Is there a safe workaround?

Prefer read-only inspection first: health endpoints, deployment history, service logs, database health/replication indicators, error monitoring, and provider status. Capture timestamps and relevant correlation/request IDs. Redact credentials, tokens, private keys, payment details, and unnecessary personal data.

Do not infer root cause from correlation alone. Record hypotheses as hypotheses until validated.

## 3. Containment decision

The incident lead coordinates containment with the service owner and relevant technical/security owner.

Potential containment actions, only when applicable and explicitly authorized:

- Pause or roll back a recent application release using the platform's documented procedure.
- Disable an affected feature flag or route if a tested, approved control exists.
- Revoke or rotate exposed credentials through the provider's secure control plane.
- Restrict access to an affected component or isolate a compromised workload.
- Temporarily disable a risky integration while preserving essential safe functionality.

Before acting, document expected benefit, user impact, reversibility, dependencies, and approval. Prefer the smallest reversible action that reduces risk. Do not run destructive database commands, delete data, alter migrations, change payment settlement, or modify wallet/token state as an improvised containment step. Preserve relevant evidence and follow the security/privacy lead's instructions.

## 4. Recovery

1. Confirm the suspected cause or clearly state that it remains unknown.
2. Select a recovery plan with the service owner and technical responder.
3. Confirm backups, rollback points, migration compatibility, and data-integrity implications before any stateful recovery.
4. Apply the approved change through the normal reviewed deployment/change process.
5. Validate the affected service using documented health checks and representative user workflows.
6. Check dependent services and monitor for recurrence.
7. Record what was changed, who approved it, deployment or change identifiers, validation evidence, and remaining risks.

A passing health endpoint is not sufficient evidence that all user workflows, permissions, or data integrity have recovered.

## 5. Communications

The communications owner prepares updates from confirmed facts and obtains approval from the service owner.

A useful update includes:
- What capability is affected and which environment is involved.
- The user impact currently confirmed.
- Whether a workaround is available.
- What the team is doing next.
- When the next update is expected, if an update cadence has been approved.

Do not disclose exploitable technical details, credentials, private user information, or unverified root-cause claims. Do not promise restoration times unless the service owner has approved a defensible estimate. If impact or cause is unknown, say so plainly.

## 6. Security and privacy incidents

For suspected credential exposure, unauthorized access, or sensitive-data exposure:

1. Escalate promptly to the designated security/privacy lead and service owner.
2. Preserve relevant logs and evidence with restricted access and timestamps.
3. Avoid copying secrets or sensitive records into tickets, chat, commits, or public reports.
4. Use the provider's approved process to revoke or rotate affected credentials.
5. Determine the affected systems, accounts, data categories, and exposure window based on evidence.
6. Route legal, regulatory, and notification decisions to qualified reviewers. This runbook does not determine reportability or notification obligations.

## 7. Severity reassessment and handoff

Reassess severity whenever scope, duration, security exposure, affected users, or workaround availability changes. Record the prior and new severity, timestamp, rationale, evidence, and approving role. On shift or responder handoff, explicitly transfer current impact, open hypotheses, actions in progress, approvals needed, and the next checkpoint.

## 8. Resolution and post-incident review

Before resolving:
- The affected capability has been restored or an accepted mitigation is in place.
- Relevant user workflows and dependencies have been checked.
- Data integrity and security concerns have been assessed by the appropriate owner.
- Remaining risks and monitoring needs are documented.
- The incident record includes resolution time and resolution summary.

After resolution, hold a review proportionate to severity. Focus on system improvements, not blame. Record:
- Impact and duration, supported by evidence.
- Detection and response timeline.
- Root cause, if established; otherwise unresolved questions.
- What worked and what hindered response.
- Corrective and preventive actions, each with an owner and due date.
- Follow-up verification criteria.

Close only when required follow-up ownership is recorded or an explicit reason is documented for having none.

## 9. Operational readiness checklist

- [ ] Owner-approved incident severity policy and named role holders.
- [ ] Verified emergency and routine contact channels.
- [ ] Service inventory, dependencies, and service owners documented.
- [ ] Provider-specific rollback, backup, and credential-rotation procedures linked.
- [ ] Access-controlled incident record location established.
- [ ] Status communication approval path documented.
- [ ] Tabletop exercise completed and gaps tracked.

## 10. Important limitations

This is a procedural document, not an automated incident-management system. It does not page responders, query Sentry, inspect Railway/Render, create tickets, execute rollbacks, rotate credentials, restore databases, or send status updates. Those capabilities must be separately configured, tested, and authorized.
