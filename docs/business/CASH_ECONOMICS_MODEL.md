# SKYCOIN4444 — Cash Economics and Unit-Economics Rules

**Version:** 1.0 · 29 December 2026  
**Status:** proposed operating model; not a live price list, accounting policy, or payment authorization.

## 1. The rule: cash economics must be separate from token/game economics

The existing `shared/economy-model.ts` simulator is a sandbox model denominated primarily in SKY444T units. Its own disclaimer says SKY444T is a $0-value Ethereum Sepolia testnet token. Those modeled units are not USD revenue, cash, profit, vendor payouts, charity donations, or evidence of customer demand.

Until a real payment provider, production ledger, settlement reconciliation, refunds, taxes, and finance controls are independently verified:

- Report sandbox SKY444T activity only as test-unit activity.
- Report actual fiat revenue only from settled provider transactions reconciled to bank deposits.
- Do not convert SKY444T balances, sinks, burns, featured slots, wagers, or modeled token allocations into USD.
- Do not count marketplace GMV as platform revenue.
- Do not count charity allocations as platform revenue or profit.
- Do not count vendor/creator allocations as platform revenue.
- Exclude wagering, raffles, token speculation, staking, yield, and token sinks from the initial business model.

## 2. Recommended first business: paid learning + bounded HOPE AI

Start with one clear offer: guided learning and language practice with optional, budget-controlled HOPE AI assistance.

Suggested price tests (hypotheses, not enabled prices):
- Free: a useful starter learning path and limited AI usage.
- Individual: test $15/month and $20/month with real interviews and a small pilot.
- Annual: test only after monthly retention is demonstrated; do not assume an annual discount before costs and churn are measured.
- No lifetime plan until long-term AI, support, hosting, and content liabilities are modeled.

Every paid plan needs server-side entitlements, usage caps, cancellation, refunds, support, tax handling, and a clear AI-provider disclosure. Never offer unlimited AI usage at a fixed price without enforced budgets and rate limits.

## 3. Subscription unit economics

For each paid account, calculate:

`Contribution per subscriber = collected subscription revenue - refunds - payment processing - AI/provider usage - variable hosting/storage - variable support/moderation costs - applicable taxes borne by the business`

`Contribution margin % = contribution per subscriber / collected subscription revenue × 100`

`Break-even paid subscribers = monthly fixed operating costs / contribution per subscriber`

Illustrative example only (replace every assumption with actual invoices and provider rates):

| Item | Example per $20 subscription |
|---|---:|
| Collected subscription revenue | $20.00 |
| Payment processing assumption | -$0.88 |
| AI usage budget | -$3.00 |
| Variable support / refund reserve | -$1.00 |
| Contribution before fixed costs and tax | **$15.12** |
| Contribution margin | **75.6%** |

The $0.88 processing line is only an example assumption (2.9% + $0.30); actual processor pricing, country, card mix, taxes, refunds, and disputes must replace it. This is not a claim about a current provider contract.

If monthly fixed operating costs were $2,000, the illustrative break-even would be 133 subscribers at $15.12 contribution each (round up). This excludes founder salary unless explicitly included in fixed costs. A business that ignores founder labor can appear profitable while not being economically sustainable.

## 4. Marketplace economics: GMV is not revenue

Recommended test split for a future real-money marketplace (requires vendor interviews and legal/accounting review):

- Vendor: 88% of item subtotal.
- Platform commission: 10%.
- Optional, separately disclosed charity allocation: 2%.

All three shares total 100%. Do not describe the 2% as a tax-deductible donation unless a qualified recipient, payment flow, receipts, and legal/tax treatment support that claim. The user should be able to see the split before purchase.

Illustrative $100 item subtotal:
- GMV: $100.00 (the customer's item subtotal, not platform revenue).
- Vendor allocation: $88.00.
- Charity allocation: $2.00 (only if the buyer has accepted this disclosed allocation and it is actually remitted).
- Platform gross commission: $10.00.
- If the platform absorbs an illustrative $3.20 card-processing fee, platform contribution is $6.80 before refunds, disputes, support, hosting, taxes, and fixed costs.

If processing fees are charged to the vendor instead, disclose it clearly and reflect it in the vendor agreement and payout report. Never silently subtract fees or count the processor charge twice.

The current sandbox default is 5% platform / 2% charity / 93% vendor. At a $100 sale that leaves $5 platform gross; with the same illustrative $3.20 processor fee, only $1.80 remains before other costs. That may be too thin for customer acquisition, returns, fraud, and support. Treat 10% as a pricing hypothesis to test, not a change to live configuration.

## 5. Creator economics

The existing 85% creator / 10% platform / 5% charity split is a sandbox allocation, not net profit. If used in a real payment product, state whether payment processing is deducted from the platform share or allocated separately. Show gross receipts, refunds, processor fees, creator payable, charity payable, and platform contribution as separate ledger lines.

Do not promise creator payouts until identity checks, tax reporting, fraud/chargeback reserves, payout timing, minimum thresholds, and payment-provider approval are in place.

## 6. Charity accounting

Charity is a payable liability, not platform income. Record:
- amount collected and transaction reference;
- named recipient and eligibility review;
- amount remitted, date, and transfer reference;
- fees/refunds/chargebacks and who bears them;
- public reporting that does not expose donor personal data.

Never count an unremitted allocation as "impact generated" or imply tax deductibility without appropriate substantiation.

## 7. Required finance ledger for real money

Use integer minor currency units (e.g. cents) and an explicit ISO currency code. Never mix cents, dollars, SKY444T, points, or other tokens in one numeric field.

For every real-money transaction, store separate immutable entries for:
- customer charge / gross amount;
- discounts and taxes;
- refunds and chargebacks;
- payment processor fees;
- platform commission;
- vendor/creator payable;
- charity payable;
- payout/settlement status and provider references;
- currency, timestamps, idempotency key, and reconciliation status.

Use double-entry accounting or a reviewed subledger design. Reconcile provider balance transactions to bank deposits daily. Record reversals as new entries; do not overwrite historical ledger rows. Restrict finance actions by role and log every adjustment. Have an accountant review revenue recognition, sales tax, 1099/vendor reporting, charity treatment, and refunds before launch.

## 8. Monthly operating dashboard

Publish these separately, in USD:
1. Gross sales / GMV.
2. Settled platform revenue (excluding tax, refunds, vendor/creator payable, and charity payable).
3. Refunds and chargebacks.
4. Payment processing fees.
5. AI/provider costs.
6. Hosting, storage, email, monitoring, and software costs.
7. Support, moderation, content, and contractor costs.
8. Contribution profit.
9. Fixed operating expenses, including a reasonable founder compensation assumption.
10. Operating profit/loss and cash runway.

Also track funnel metrics: visitor → signup → activated user → weekly active user → paid conversion → renewal → churn. A large visitor count without activation, retention, or paid conversion is not a business model.

## 9. Immediate corrections and gates

- The current Economy page says "1 SKY444T" has an in-app utility credit value of "$0.44" while the treasury disclaimer says SKY444T is a "$0-value" Sepolia test token. These statements conflict. Remove the $0.44 valuation/credit claim unless it is strictly a non-transferable, non-redeemable internal points conversion clearly labeled as a fictional demo unit; preferred action is to show no USD equivalent.
- The simulator currently combines token-denominated marketplace, school, creator, featured-slot, and wager assumptions with an OPEX field also denominated in SKY444T. It must remain labeled sandbox-only and must never be presented as a USD profit forecast.
- Do not treat featured-slot token spend, token burns/recycling, wagers, raffles, or player pools as cash revenue.
- Keep real payments and financial features disabled until credentials are rotated, the live financial flag is safely off, backups and restore are proven, payment and refund flows are tested, and legal/accounting/security reviews are complete.
- Before changing commission or prices in production, run vendor/customer interviews and model payment fees, returns, chargebacks, tax, fraud, support, and acquisition cost.

## 10. Acceptance criteria for a real economics release

- [ ] USD ledger and SKY444T sandbox ledger are separate by schema and UI.
- [ ] All monetary values use integer minor units and explicit currency.
- [ ] GMV, platform revenue, vendor payable, charity payable, processor fees, refunds, and profit are distinct.
- [ ] Pricing and fee schedules are versioned and shown before checkout.
- [ ] Subscription usage caps prevent AI-cost blowouts.
- [ ] Payment webhooks are signature-verified and idempotent.
- [ ] Refunds, chargebacks, cancellations, and failed payments are tested.
- [ ] Provider settlements reconcile to the bank.
- [ ] Finance roles, audit trail, and monthly close process exist.
- [ ] Accountant, legal, and security review is documented before live collection.

**Bottom line:** a healthy SKYCOIN4444 business earns from a real customer problem, keeps enough contribution margin after variable costs, pays vendors and charities transparently, and can prove cash revenue and profit from reconciled records. Tokens, simulated activity, GMV, and feature count do not substitute for that.
