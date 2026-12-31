# SKYCOIN44 security notes

## Scope

This document covers the experimental fixed-supply ERC-20 prototype in this directory. It is not a security audit, legal opinion, or approval to deploy.

## Current design

- ERC-20 name and symbol: SKYCOIN44 / SKY44.
- Fixed initial supply: 100,000,000 tokens with 18 decimals.
- Entire initial supply is minted to the deployment address in the constructor.
- No public mint, burn, pause, owner, upgrade, staking, rewards, governance, swap, fee, or payment functions are included.
- Intended first network for any separately approved deployment: Base Sepolia only.

## Threats and mitigations to review

| Threat | Current mitigation or required review |
|---|---|
| Unauthorized supply inflation | No public mint function; retain a regression test that calls the absent selector and expects failure. |
| Deployment to the wrong network | Keep deployment out of CI; verify chain ID and deployment address manually before any separately approved test deployment. |
| Compromised deployer key | Use a dedicated test-only wallet; never commit keys or seed phrases; do not reuse production credentials. |
| Incorrect or unreviewed dependencies | Pin library versions in automated verification and review dependency changes. |
| Misleading claims about token utility or value | Describe this as an experimental prototype; do not promise returns, liquidity, rewards, or exchange listings. |
| Future reward or marketplace integration creates financial risk | Keep these features out of scope until separately designed, threat-modeled, legally reviewed, and explicitly approved. |
| Test coverage gives false confidence | CI tests are not an audit; require independent review before any public deployment. |

## Release gates

Do not deploy to Base Sepolia or Base mainnet as part of CI. Do not enable financial features, conduct a token sale, create a liquidity pool, distribute real rewards, or describe the token as an investment.

Before any deployment proposal:
1. Run the pinned build and test workflow and retain its logs.
2. Review the complete contract and dependency diff.
3. Obtain an independent smart-contract security review.
4. Document custody, allocation, key management, operational ownership, and recovery procedures.
5. Obtain legal and tax review appropriate to the intended jurisdictions and functionality.
6. Obtain explicit approval for the exact network and transaction.

A successful CI run proves only that the configured build and tests passed for that commit. It does not prove safety, legal compliance, or production readiness.
