import { describe, expect, it } from "vitest";
import {
  COST_CATEGORIES,
  ENVIRONMENTS,
  HOSTING_OPTIONS,
  PERSISTENCE_DESIGN,
  PHASES,
  REQUIRED_STAGING_SECRET_NAMES,
  ROLLBACK_CHECKLIST,
  SEPOLIA_CHAIN_ID,
  stagingAudit,
  validateStagingConfig,
  type StagingConfig,
} from "./testnet-staging";

const good: StagingConfig = {
  environment: "staging-testnet",
  chainId: SEPOLIA_CHAIN_ID,
  simulatedCredits: true,
  realMoneyEnabled: false,
  paymentsEnabled: false,
  custodyEnabled: false,
  mintingEnabled: false,
  secretNamesPresent: [...REQUIRED_STAGING_SECRET_NAMES],
  publicTestnetLabel: true,
};

describe("testnet staging plan guardrails", () => {
  it("four environments, production gated, staging is Sepolia + simulated", () => {
    expect(ENVIRONMENTS.map((e) => e.id)).toEqual([
      "local",
      "ci",
      "staging-testnet",
      "production-gated",
    ]);
    const staging = ENVIRONMENTS.find((e) => e.id === "staging-testnet")!;
    expect(staging.chain).toContain("Sepolia");
    expect(staging.credits).toContain("simulated");
    expect(ENVIRONMENTS.find((e) => e.id === "production-gated")!.status).toContain("gated");
  });

  it("valid staging config passes; mainnet and money flags fail closed", () => {
    expect(validateStagingConfig(good)).toEqual([]);
    expect(validateStagingConfig({ ...good, chainId: 1 }).join(" ")).toContain("mainnet is gated");
    expect(validateStagingConfig({ ...good, realMoneyEnabled: true }).length).toBeGreaterThan(0);
    expect(validateStagingConfig({ ...good, paymentsEnabled: true }).length).toBeGreaterThan(0);
    expect(validateStagingConfig({ ...good, custodyEnabled: true }).length).toBeGreaterThan(0);
    expect(validateStagingConfig({ ...good, mintingEnabled: true }).length).toBeGreaterThan(0);
    expect(validateStagingConfig({ ...good, simulatedCredits: false }).length).toBeGreaterThan(0);
    expect(validateStagingConfig({ ...good, publicTestnetLabel: false }).length).toBeGreaterThan(0);
    expect(
      validateStagingConfig({ ...good, secretNamesPresent: ["DATABASE_URL"] }).join(" "),
    ).toContain("JWT_SECRET");
  });

  it("plan completeness: hosting, persistence, phases, rollback, costs", () => {
    expect(HOSTING_OPTIONS.length).toBeGreaterThanOrEqual(4);
    expect(PERSISTENCE_DESIGN.map((p) => p.domain)).toEqual(
      expect.arrayContaining(["paper-trading", "agents", "shop", "gaming", "sky-live"]),
    );
    expect(PHASES).toHaveLength(6);
    for (const phase of PHASES) {
      expect(phase.definitionOfDone.length).toBeGreaterThan(20);
      expect(phase.gate.length).toBeGreaterThan(10);
    }
    expect(ROLLBACK_CHECKLIST.length).toBeGreaterThanOrEqual(5);
    expect(COST_CATEGORIES.length).toBeGreaterThanOrEqual(8);
    expect(stagingAudit().honestStatus).toContain("nothing deployed");
  });
});
