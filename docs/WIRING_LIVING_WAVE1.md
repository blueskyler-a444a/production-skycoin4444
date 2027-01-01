# Wiring living + Wave 1

- livingLaunch.* and hopeBrief.* wired in server/routers.ts (wave1.* already wired in #273).
- /living route combines LivingLaunch, HopeBriefAway, Wave1LiveScreens.
- Simulation/testnet only. Wave1 migration SQL in drizzle/manual/ pending staging verification (auto-apply failed CI migrate in #273).
- Production blockers: hosting/domain/budget/legal/audit/custody (Skyler decisions).
