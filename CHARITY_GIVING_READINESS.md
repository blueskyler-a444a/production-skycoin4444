# SKYCOIN4444 Charity & Giving Readiness

## Product direction

Charity is a first-class ecosystem area alongside learning, community, creator tools, and games. The intended experience is a trustworthy giving hub: discover causes, review organizations and campaigns, learn what a campaign intends to do, and later support it through a properly settled donation flow.

## Current implementation safeguards

- The public charity page includes an organization/campaign application form requiring organization name and country, with optional registration number, HTTPS website, and HTTPS evidence link.
- New campaign submissions are stored with `isVerified=false` and `reviewStatus=pending`.
- An administrator-only review queue exposes pending applications; administrator decisions are limited to approve/reject and require a written review note.
- Approval requires an evidence-document HTTPS link; approval/rejection updates are guarded against stale concurrent reviews and write an audit record in the same database transaction.
- Review history is accessible only to administrators; public campaign listing still requires active status and `isVerified=true`.
- Apply the `drizzle/0009_charity_campaign_review_workflow.sql` migration before deploying this code. It preserves previously verified campaigns as approved and leaves other existing campaigns pending.
- Public campaign lists and direct campaign lookups only expose active campaigns marked verified.
- The charity page no longer displays fabricated sample DAO proposals, donor identities, donation totals, partner counts, beneficiary claims, or impact milestones.
- Governance and public donor recognition are labeled as not live until persisted proposals, real voting, and privacy controls exist.
- The donation mutation fails closed. There is no connected payment processor, custody flow, or confirmed on-chain transfer in this preview; a database insert is not a donation.
- The UI does not offer a fake donation confirmation. Donation controls remain disabled until payment and settlement are implemented and reviewed.

## Application and review workflow

1. Applicants use the Charity Hub Apply tab and submit organization identity, country, campaign purpose, funding goal, and a required HTTPS evidence-document link.
2. Submissions stay private and pending. Only administrators can access the review queue at `/admin/charity-review`.
3. Reviewers must enter a written note and choose approve or reject. Approval is blocked without an evidence link; the campaign update and audit record are committed in one transaction.
4. Approved campaigns become eligible for public listing. Rejected and pending campaigns remain hidden. Review history is administrator-only.
5. Apply migration `drizzle/0009_charity_campaign_review_workflow.sql` before deploying the application code.

The workflow is an internal publication review, not a legal determination that an organization is a registered nonprofit or that donations are tax-deductible.

## Required before accepting donations

1. Define the legal operating model: platform facilitator, fiscal sponsor, or direct charitable organization; obtain qualified legal and tax review.
2. Establish nonprofit/recipient due diligence and a documented review process, including jurisdiction, registration, sanctions screening where applicable, and beneficial control checks.
3. Integrate a regulated payment provider or independently reviewed on-chain settlement flow. Never treat an internal database record as proof of payment.
4. Define fees, refunds, chargebacks, restricted gifts, custody, disbursement timing, tax receipts, and donor support responsibilities.
5. Reconcile every donation from provider/chain receipt through settlement, fees, refunds, payout, and recipient acknowledgement.
6. Publish evidence-backed reports: amount received, amount disbursed, fees, recipient, purpose, transaction references, and outcome evidence.
7. Add privacy controls for anonymous giving and public recognition; never expose donor identities through aggregate leaderboard queries.
8. Add fraud monitoring, abuse reporting, campaign pause controls, incident response, audit logs, and an independent security review.
9. Add owner-facing status and resubmission flow for rejected applications, plus reviewer evidence checklist and dual-control approval for high-risk cases.
10. Test end-to-end with sandbox payments and a disposable staging environment before any limited pilot.

## Release decision

**Preview only. Donations are disabled.** Campaign visibility is restricted to reviewed records. This document is a readiness plan, not a legal, tax, nonprofit, payment, or security certification.
