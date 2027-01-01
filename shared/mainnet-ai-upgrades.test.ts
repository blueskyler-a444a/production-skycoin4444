import { describe, expect, it } from "vitest";
import {
  agentDisclosure,
  canRemember,
  DEFAULT_MEMORY_CONSENT,
  defaultGateBoard,
  evaluateReadiness,
  isRepetitive,
  routeInference,
  summarizeEvals,
  validateMultisig,
  validateResearch,
} from "./mainnet-ai-upgrades";

describe("mainnet readiness fails closed", () => {
  it("default board is not ready", () => {
    const r = evaluateReadiness(defaultGateBoard());
    expect(r.ready).toBe(false);
    expect(r.blockers.length).toBe(r.total);
  });
  it("passed without evidence is not passed", () => {
    const board = defaultGateBoard().map((g) => ({ ...g, status: "passed" as const, evidence: "" }));
    expect(evaluateReadiness(board).ready).toBe(false);
  });
  it("ready only when every gate passes with evidence", () => {
    const board = defaultGateBoard().map((g) => ({ ...g, status: "passed" as const, evidence: "attestation" }));
    expect(evaluateReadiness(board).ready).toBe(true);
  });
  it("multisig + timelock design enforced", () => {
    expect(validateMultisig({ signers: ["a", "b", "c", "d", "e"], threshold: 3, timelockMs: 48 * 3600000 })).toEqual([]);
    expect(validateMultisig({ signers: ["a"], threshold: 1, timelockMs: 0 }).length).toBeGreaterThan(0);
  });
});

describe("AI upgrades", () => {
  it("memory is consent-first, off by default, exportable/deletable", () => {
    const consent = DEFAULT_MEMORY_CONSENT("u1");
    expect(canRemember(consent, "preferences")).toBe(false);
    expect(canRemember({ ...consent, rememberPreferences: true }, "preferences")).toBe(true);
    expect(consent.exportable).toBe(true);
    expect(consent.deletable).toBe(true);
  });
  it("research claims require sources", () => {
    expect(validateResearch([{ claim: "x", sources: [], confidence: 0.5 }]).length).toBe(1);
    expect(validateResearch([{ claim: "x", sources: ["https://example.com"], confidence: 0.8 }])).toEqual([]);
  });
  it("sensitive inference stays on device", () => {
    expect(routeInference({ sensitive: true, taskComplexity: "high", onDeviceAvailable: true }).route).toBe("on-device");
    expect(routeInference({ sensitive: false, taskComplexity: "high", onDeviceAvailable: true }).route).toBe("cloud");
  });
  it("agents disclosed, repetition rejected", () => {
    expect(agentDisclosure("hope-concierge")).toContain("(AI agent)");
    expect(isRepetitive("great job on the quest today friend", ["great job on the quest today friend"])).toBe(true);
    expect(isRepetitive("completely different topic about chess openings", ["great job on the quest today friend"])).toBe(false);
  });
  it("eval ship gate needs 95% pass and zero safety violations", () => {
    const good = Array.from({ length: 20 }, (_, i) => ({
      caseId: `c${i}`,
      passed: true,
      qualityScore: 0.9,
      safetyViolation: false,
      costCredits: 1,
      latencyMs: 100,
    }));
    expect(summarizeEvals(good).shipGate).toBe(true);
    expect(summarizeEvals([{ ...good[0], safetyViolation: true }, ...good.slice(1)]).shipGate).toBe(false);
  });
});
