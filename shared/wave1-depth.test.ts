import { describe, expect, it } from "vitest";
import {
  InMemoryWave1Repository,
  PERSISTENCE_PLAN,
  WAVE1_AREAS,
  WAVE1_DEPTH,
  screenContractAudit,
  validateWave1Action,
  wave1Audit,
} from "./wave1-depth";

describe("Wave 1 depth board", () => {
  it("covers shop, identity, HOPE, community, SkyChat, SkySchool, agents, charity", () => {
    expect(WAVE1_DEPTH.map((r) => r.area).sort()).toEqual([...WAVE1_AREAS].sort());
    expect(wave1Audit()).toEqual([]);
  });
  it("honest status: implemented/tested in simulation, never deployed/operational yet", () => {
    for (const row of WAVE1_DEPTH) {
      expect(row.status.deployed).toBe(false);
      expect(row.status.operational).toBe(false);
      expect(row.trustLabel).toBe("simulation");
    }
  });
  it("every screen contract has all states, trust label, accessibility", () => {
    expect(screenContractAudit()).toEqual([]);
  });
});

describe("persistence scaffolding", () => {
  it("in-memory repository derives balance from the ledger", async () => {
    const repo = new InMemoryWave1Repository();
    await repo.appendLedger({ id: "1", area: "shop", kind: "earn", amountCredits: 100, reason: "quest", at: 1 });
    await repo.appendLedger({ id: "2", area: "charity", kind: "give", amountCredits: 25, reason: "gift", at: 2 });
    expect(await repo.balanceCredits()).toBe(75);
    expect((await repo.ledgerFor("charity")).length).toBe(1);
  });
  it("rejects non-positive amounts and reasonless entries", async () => {
    const repo = new InMemoryWave1Repository();
    await expect(
      repo.appendLedger({ id: "x", area: "shop", kind: "spend", amountCredits: 0, reason: "x", at: 1 }),
    ).rejects.toThrow();
    await expect(
      repo.appendLedger({ id: "y", area: "shop", kind: "spend", amountCredits: 5, reason: " ", at: 1 }),
    ).rejects.toThrow();
  });
  it("plan is scaffolding only: nothing executed, no production DB", () => {
    expect(PERSISTENCE_PLAN.executed).toBe(false);
    expect(PERSISTENCE_PLAN.productionDbTouched).toBe(false);
    expect(PERSISTENCE_PLAN.tables.length).toBeGreaterThanOrEqual(5);
  });
});

describe("lawful guardrails", () => {
  const base = {
    area: "shop" as const,
    simulatedCredits: true,
    realMoney: false,
    gambling: false,
    pumping: false,
    fakeEngagement: false,
    mainnet: false,
    agentDisclosed: true,
  };
  it("accepts lawful simulated action", () => {
    expect(validateWave1Action(base)).toEqual([]);
  });
  it("rejects gambling, pumping, fake engagement, real money, mainnet", () => {
    const errors = validateWave1Action({
      ...base,
      simulatedCredits: false,
      realMoney: true,
      gambling: true,
      pumping: true,
      fakeEngagement: true,
      mainnet: true,
    });
    expect(errors.length).toBeGreaterThanOrEqual(6);
  });
  it("agents must be disclosed in community and agents areas", () => {
    expect(validateWave1Action({ ...base, area: "community", agentDisclosed: false }).length).toBe(1);
    expect(validateWave1Action({ ...base, area: "agents", agentDisclosed: false }).length).toBe(1);
  });
});
