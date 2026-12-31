# ## Sprint 2 — route and navigation integrity

### Objective
Reduce the number of confusing entry points by verifying the registered route surface and the links that lead into it. This sprint builds on Sprint 1's inventory; it does not add new product features.

### Baseline snapshot
Source: `client/src/App.tsx` on `main`, read 29 December 2026.
- Route declarations matching the explicit `<Route path="...">` pattern: **437**
- Unique path strings in that subset: **434**
- Duplicate literal path strings in that subset: **3**

This is a static source scan, not a complete runtime route inventory. Routes expressed through other syntax, nested components, redirects, generated route lists, or conditional branches may not be included. A browser smoke test is still required.

### Work order
1. Finish and review PR #69 storefront consolidation; verify legacy aliases land on `/marketplace` and the four category filters do not imply nonexistent inventory.
2. Extract every route declaration, redirect, and navigation destination from the app and shared navigation components.
3. Compare internal links with registered destinations; classify valid route, intentional external link, redirect alias, and unresolved destination.
4. Add regression tests for canonical marketplace routing and any confirmed broken high-traffic links.
5. Browser-smoke the core journeys: Home → Learn, Home → Trade, Home → HOPE AI, Home → Community, and Marketplace → product detail/cart (without completing a payment).
6. Record route-level evidence; do not treat SPA fallback HTTP 200 as proof that a route exists.

### Acceptance criteria
- [ ] Complete route and redirect inventory with source locations.
- [ ] Navigation destinations reconciled against route inventory.
- [ ] No unresolved internal links in the five core journeys.
- [ ] Marketplace aliases and category filters covered by tests.
- [ ] Browser smoke results recorded on staging.
- [ ] No production merge/deploy without explicit approval.

### Guardrails
No real-money trading, deposits, payouts, custody, or live payment activation. Do not invent products or availability. Do not merge to `main` or trigger production deployment as part of this sprint.
