# SKYCOIN44 — Base Sepolia prototype

A standalone Foundry package for a fixed-supply ERC-20 prototype for the SKYCOIN4444 ecosystem.

## Token parameters

| Parameter | Value |
|---|---|
| Name | SKYCOIN44 |
| Symbol | SKY44 |
| Network target | Base Sepolia (testnet only) |
| Chain ID | 84532 |
| Standard | ERC-20 |
| Initial supply | 100,000,000 SKY44 |
| Decimals | 18 |
| Supply policy | Fixed; no public mint function |
| Initial allocation | 100% to the deployment address |

The contract only creates and transfers the initial supply. It does not implement reward distribution, staking, governance, swaps, fees, payment processing, or marketplace settlement.

## Prerequisites

- Foundry (forge, cast)
- Git
- Test ETH for Base Sepolia, only if you later choose to deploy the test contract

## Install dependencies

Run these commands from this directory:

    forge install foundry-rs/forge-std --no-commit
    forge install OpenZeppelin/openzeppelin-contracts --no-commit

## Build and test locally

    forge build
    forge test -vv

These commands compile and run local tests. They do not contact Base or broadcast transactions.

## Base Sepolia settings

- Chain ID: 84532
- RPC: https://sepolia.base.org
- Explorer: https://sepolia.basescan.org/

## Optional testnet deployment — NOT run by this change

Only after a separate explicit approval, configure a dedicated test wallet and Base Sepolia test ETH. Keep the private key in a local ignored .env file or a secure secret manager. Never commit keys, seed phrases, or production credentials.

Example command for a future, separately approved testnet deployment:

    source .env
    forge create src/SKYCOIN44.sol:SKYCOIN44 \
      --rpc-url "$BASE_SEPOLIA_RPC_URL" \
      --private-key "$DEPLOYER_PRIVATE_KEY" \
      --broadcast

Do not run this command as part of ordinary build or test workflows. It broadcasts a transaction and requires test ETH.

## Security and release status

This is experimental software, not an audited token or a live financial service. No production deployment, token sale, liquidity pool, exchange listing, rewards payout, or investment offering is authorized by this package.

Before any public launch: obtain an independent smart-contract audit, review applicable legal and tax requirements, document allocation and governance, assess wallet and custody risks, and obtain explicit release approval. Token supply does not imply market value or liquidity.
