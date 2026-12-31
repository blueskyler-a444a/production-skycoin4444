# Post-Incident Review Template

**Status:** Proposed template — incident owner review required  
**Principle:** Blameless learning. Focus on system conditions, decisions, detection, and safeguards rather than attributing fault to individuals.

## Record

- Incident ID:
- Review title:
- Review date/time (UTC):
- Facilitator:
- Participants/roles:
- Affected services:
- Severity and incident status:

## Executive summary

Describe what happened, the user or service impact, and the current resolution state. Separate confirmed facts from hypotheses.

## Impact

- Affected users or workflows:
- Start/end time and duration (if known):
- Availability, integrity, privacy, or security impact:
- Known unknowns and measurement limitations:

## Timeline

| Time (UTC) | Event | Source/evidence reference | Confidence/notes |
|---|---|---|---|
| | | | |

## Contributing factors

Describe technical and organizational conditions that combined to make the incident possible or prolonged it. Avoid single-person blame and unsupported root-cause claims.

## What went well

- 

## What could be improved

- 

## Corrective and preventive actions

| Action | Owner/role | Due date (UTC) | Status | Verification evidence |
|---|---|---|---|---|
| | | | open | |

Every action should be specific, owned, time-bounded, and verifiable. If an action is deferred or rejected, record the rationale and approving owner.

## Review and closure

- Evidence reviewed:
- Remaining risks:
- Follow-up review date:
- Incident owner approval:
- Independent reviewer and findings:

## Handling rules

- Do not include passwords, API keys, private keys, session cookies, payment data, or unnecessary personal information.
- Link to approved, access-controlled evidence; do not paste sensitive raw logs into this document.
- Mark estimates and hypotheses clearly.
- Preserve dissenting interpretations where facts remain uncertain.
- This template does not itself approve production changes, determine legal obligations, or prove the incident is fully resolved.
