# Incident Evidence Collection Standard

**Status:** Proposed operational standard — owner review required  
**Scope:** Evidence collected during SKYCOIN4444 service, security, privacy, availability, and data-integrity incidents.

## 1. Purpose

Create a consistent, privacy-conscious record that allows responders and reviewers to understand what was observed, when it was observed, how it was obtained, and whether it was altered. Evidence collection must be proportionate to the incident and authorized by the service owner or designated incident lead.

## 2. Evidence record fields

For each evidence item, record:

- Evidence ID and related incident ID.
- Short description and evidence category (log, metric, deployment record, configuration snapshot, screenshot, test output, provider notice, or other).
- Source system and environment (production, staging, or development).
- Collector role, collection timestamp in UTC, and source time zone if different.
- Relevant time range and known clock-synchronization limitations.
- Collection method/tool and version where practical.
- Original filename or provider reference, if applicable.
- Integrity digest (prefer SHA-256) when an authorized export is available.
- Storage location/reference and access classification.
- Redactions performed and reason.
- Known gaps, uncertainty, and follow-up required.

Do not include secret values in metadata. A digest can help detect later changes but does not prove who created the evidence, whether the source was trustworthy, or whether collection was complete.

## 3. Safe collection procedure

1. Confirm the incident ID, collection purpose, scope, and authorized collector.
2. Prefer read-only queries and provider-supported exports.
3. Record the query, filters, time window, environment, and source system.
4. Preserve original exports where policy and authorization permit; create redacted working copies for broader review.
5. Record timestamps in UTC and note clock drift or missing timestamps.
6. Calculate and record a SHA-256 digest for exported files when the approved environment supports it.
7. Store evidence only in an approved access-controlled location. Link to the location rather than copying sensitive data into chat or source control.
8. Add an incident timeline entry describing what was collected and any limitations.
9. Restrict access to people with a response or review need; record access where the storage system supports it.

## 4. Redaction and minimization

Never place passwords, API keys, access tokens, private keys, session cookies, payment card data, or unnecessary personal information in incident tickets, commits, screenshots, or public reports. Redact unrelated user identifiers and payloads. Keep an unredacted original only where explicitly authorized and required for investigation, with tighter access controls. If a secret is exposed, treat it as compromised and follow the credential-rotation procedure; do not repeat it in the evidence record.

## 5. Integrity and provenance

- Preserve the original export where authorized and avoid editing it in place.
- Record a cryptographic digest and algorithm for exported files where feasible.
- Record who collected the item, from which source, and by what method.
- Record any transformation, filtering, export, redaction, or transfer.
- Do not describe a digest as proof of authenticity or chain of custody by itself.
- If evidence is incomplete, unavailable, or potentially altered, document that limitation plainly.

## 6. Retention and disposal

Follow the approved retention schedule, legal hold, provider terms, and privacy/security requirements. This standard does not set retention periods. Do not delete evidence while an incident review, investigation, or legal hold is active. Disposal must be authorized and recorded by the designated owner.

## 7. Evidence index template

| Field | Value |
|---|---|
| Evidence ID | `EV-<incident-id>-<sequence>` |
| Incident ID | |
| Category | |
| Source/environment | |
| Collector | |
| Collected at (UTC) | |
| Source time range | |
| Method/tool | |
| Storage reference | |
| SHA-256 (if available) | |
| Redaction summary | |
| Access classification | |
| Limitations/follow-up | |

## 8. Review checklist

- [ ] Collection was authorized and proportionate.
- [ ] Source, environment, collector, and timestamps are recorded.
- [ ] Secrets and unnecessary personal data are excluded or appropriately protected.
- [ ] Original and redacted copies are clearly distinguished.
- [ ] Integrity digest is recorded where feasible, without overstating its meaning.
- [ ] Storage is access-controlled and retention requirements are known.
- [ ] Evidence item is linked to the incident timeline.
- [ ] Gaps and uncertainty are documented.

## 9. Limitations

This is a procedural standard, not an evidence-management service. It does not query logs, export provider data, compute hashes, create immutable storage, enforce access controls, or establish legal chain of custody. Provider-specific controls and retention rules require separate review and configuration.
