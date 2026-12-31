# Sprint 421 — SKYCOIN44 supply invariants

## Scope
Add stateful Foundry invariant coverage for the current fixed-supply SKYCOIN44 prototype. This sprint does not add privileged roles, token features, deployment scripts, or financial functionality.

## Existing contract facts
The current source imports OpenZeppelin ERC20 and mints 100,000,000 tokens to the deployer in its constructor. It exposes no owner, public mint, pause, burn, upgrade, blacklist, or external-call function. Therefore role separation and CEI are not applicable to the present implementation; any future privileged functionality must be separately designed and documented.

## Implemented
- Added a bounded transfer handler and four actor contracts.
- Stateful invariant fuzzing moves tokens among the handler and tracked actors.
- Invariant: the sum of all tracked holder balances always equals totalSupply.
- Invariant also pins totalSupply to 100,000,000 SKY44 (18 decimals).

## Important limits
- The test proves conservation only across the closed set of addresses exercised by this handler; it is not a full audit.
- The test does not establish that a deployed address matches this source.
- No claim is made that address 0x7026f58B34eD6Df814f383f201685F6435dDB3Ab is this contract. Chain ID, verified source, compiler settings, constructor arguments, and runtime bytecode must be matched before any such conclusion.
- Initial supply is concentrated in the deployment address. Allocation and custody remain explicit review items.
- No testnet/mainnet transaction, key use, token mint, liquidity action, or production change is performed.

## Verification
Run from `blockchain/skycoin44`:
```sh
forge test -vvv
```
Tests were authored but not executed in this GitHub-only workflow. Independent audit and exact deployed-bytecode verification remain required before any public launch.
