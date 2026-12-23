# PHASE 3 — HOPE AI Nav Fix + Multi-Token Ecosystem (Token Registry)

## A. HOPE AI navigation fix
- [ ] Inspect HOPE AI nav (top nav AI group, OS shell, hope-ai routes) for missing/broken/overlapping entries
- [ ] Ensure ALL available HOPE AI options are listed and route correctly
- [ ] Fix any overlapping/layout errors found across pages

## B. Token Registry (generic, no hard-coded `if token === 'SKY4'`)
- [ ] Create shared TokenRegistry (SKY4, DOGE, TRUMP, CHARITY, XP, CREATOR, GOLD) with roles/metadata
- [ ] Server: token registry module + helpers reading from registry
- [ ] DB: ensure token_balances supports arbitrary token symbols (no schema break)

## C. Wire all systems to registry (internal balances only, NO custody/keys)
- [ ] Swap: support SKY4 <-> DOGE <-> TRUMP (internal rates)
- [ ] Mining: mine into registry tokens
- [ ] Staking: stake any registry token
- [ ] Burn: burn any registry token
- [ ] Tipping: tip in any registry token
- [ ] Marketplace: accept registry tokens

## D. Governance
- [ ] Seed Genesis Governance Vote #001 (PASSED, 100%, approves SKY4+DOGE+TRUMP)
- [ ] Surface it in governance UI

## E. HOPE AI token recommendations
- [ ] HOPE AI can recommend token usage across gaming/marketplace/communities/charity/education/creator

## F. Landing page + availability
- [ ] Show DOGE/TRUMP/SKY4 + availability (swap/mine/stake/burn/tip) on landing/availability surfaces

## G. Validation & delivery
- [ ] pnpm check 0 errors
- [ ] vitest green (+ new registry/governance tests)
- [ ] visual verification
- [ ] checkpoint + deliver
