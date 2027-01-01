import { describe, expect, it } from "vitest";
import {
  AuditChain,
  PERF_BUDGETS,
  SECURITY_PROGRAM,
  ZK_UPGRADE_PATH,
  activityPubActor,
  activityPubNote,
  activityStream,
  evaluateSessionKeyAction,
  exportManifest,
  featureFlag,
  hopeModalityPlan,
  mergeSyncSets,
  perfBudgetCheck,
  personhoodV2Score,
  pinningPlan,
  presenceView,
  pushDecision,
  recommend,
  resolveConflict,
  routeAiInference,
  signAgentReceipt,
  statusPage,
  toCsv,
  validateProgrammableEscrow,
  verifyAgentReceipt,
  zkPhaseGate,
  type SyncRecord,
} from "./technology";

describe("real-time presence/activity", () => {
  it("presence decays to away/offline; activity caps per actor and labels agents", () => {
    const now = 100 * 60000;
    const view = presenceView([
      { userId: "a", status: "online", lastSeenAt: now },
      { userId: "b", status: "online", lastSeenAt: now - 10 * 60000 },
      { userId: "c", status: "online", lastSeenAt: 0 },
    ], now);
    expect(view.map((v) => v.status)).toEqual(["online", "away", "offline"]);
    const events = Array.from({ length: 10 }, (_, i) => ({ id: `${i}`, actor: "bot", actorIsAgent: true, kind: "post", at: i }));
    const stream = activityStream(events, 30, 3);
    expect(stream).toHaveLength(3);
    expect(stream[0]!.actorLabel).toContain("(AI agent)");
  });
});

describe("offline-first sync", () => {
  const rec = (over: Partial<SyncRecord>): SyncRecord => ({ id: "r1", version: 1, updatedAt: 100, deviceId: "phone", data: {}, ...over });
  it("converges deterministically; tombstones win ties", () => {
    expect(resolveConflict(rec({ version: 2 }), rec({ version: 1 })).winner.version).toBe(2);
    expect(resolveConflict(rec({ deleted: true }), rec({})).winner.deleted).toBe(true);
    const merged = mergeSyncSets([rec({ version: 1 }), rec({ id: "r2" })], [rec({ version: 3 })]);
    expect(merged).toHaveLength(2);
    expect(merged[0]!.version).toBe(3);
    expect(() => resolveConflict(rec({}), rec({ id: "other" }))).toThrow();
  });
});

describe("push quiet hours", () => {
  it("fun waits until morning; approvals break through; caps hold", () => {
    expect(pushDecision({ category: "quest", localHour: 23, sentToday: 0 }).send).toBe(false);
    expect(pushDecision({ category: "approval", localHour: 23, sentToday: 0 }).send).toBe(true);
    expect(pushDecision({ category: "social", localHour: 12, sentToday: 6 }).send).toBe(false);
    expect(pushDecision({ category: "social", localHour: 12, sentToday: 0 }).send).toBe(true);
  });
});

describe("AI routing + modality", () => {
  it("sensitive stays on-device or refuses; cloud needs consent", () => {
    expect(routeAiInference({ sensitivity: "high", modality: "text", onDeviceAvailable: true, consentToCloud: false })).toBe("on-device");
    expect(routeAiInference({ sensitivity: "high", modality: "text", onDeviceAvailable: false, consentToCloud: false })).toBe("refuse");
    expect(routeAiInference({ sensitivity: "low", modality: "image", onDeviceAvailable: false, consentToCloud: true })).toBe("cloud");
    const plan = hopeModalityPlan({ requested: "voice", onDeviceAvailable: true, sensitivity: "low", consentToCloud: false });
    expect(plan.transcriptAlwaysShown).toBe(true);
  });
});

describe("verifiable computation", () => {
  it("signed receipts verify and tampering fails; audit chain detects edits", () => {
    const receipt = signAgentReceipt(
      { agentId: "curator", taskId: "t1", input: "review listing", output: "looks good", policyDecision: "autonomous", at: 123 },
      "signing-key-at-least-16-chars",
    );
    expect(verifyAgentReceipt(receipt, "signing-key-at-least-16-chars")).toBe(true);
    expect(verifyAgentReceipt({ ...receipt, policyDecision: "approved" }, "signing-key-at-least-16-chars")).toBe(false);
    expect(receipt.inputHash).not.toContain("review");
    const chain = new AuditChain();
    chain.append("agent:curator:task-1");
    chain.append("approval:human:task-2");
    expect(chain.verify()).toBe(true);
    const snapshot = chain.snapshot();
    snapshot[0]!.data = "tampered";
    // snapshot is a copy of the array; entries are shared, so verify via a fresh chain check:
    expect(chain.verify()).toBe(false);
  });
});

describe("ZK path + smart wallets", () => {
  it("phases ship in order", () => {
    expect(ZK_UPGRADE_PATH[0]!.detail).toContain("not a ZK circuit");
    expect(zkPhaseGate(0, 1).allowed).toBe(true);
    expect(zkPhaseGate(0, 3).allowed).toBe(false);
  });
  it("session keys are scoped, capped, expiring, revocable", () => {
    const key = { id: "k1", agentId: "curator", perActionCap: 25, dailyCap: 100, spentToday: 90, expiresAt: 1000, allowedActions: ["escrow:fund"], revoked: false };
    expect(evaluateSessionKeyAction(key, { action: "escrow:fund", amount: 10, now: 500 }).allowed).toBe(true);
    expect(evaluateSessionKeyAction(key, { action: "escrow:fund", amount: 20, now: 500 }).allowed).toBe(false); // daily cap
    expect(evaluateSessionKeyAction(key, { action: "wallet:drain", amount: 1, now: 500 }).allowed).toBe(false);
    expect(evaluateSessionKeyAction({ ...key, revoked: true }, { action: "escrow:fund", amount: 1, now: 500 }).allowed).toBe(false);
    expect(evaluateSessionKeyAction(key, { action: "escrow:fund", amount: 1, now: 2000 }).allowed).toBe(false);
  });
  it("programmable escrow must sum to 100", () => {
    expect(validateProgrammableEscrow([{ milestone: "draft", releasePct: 40, requires: "delivery" }, { milestone: "final", releasePct: 60, requires: "approval" }]).valid).toBe(true);
    expect(validateProgrammableEscrow([{ milestone: "draft", releasePct: 40, requires: "delivery" }]).valid).toBe(false);
  });
});

describe("federation", () => {
  it("ActivityPub shapes and pinning plan", () => {
    const actor = activityPubActor({ username: "skyler", domain: "skycoin4444.example", displayName: "Skyler" });
    expect(actor.inbox).toContain("/inbox");
    const note = activityPubNote({ actorId: actor.id, content: "hello fediverse", publishedAt: "2027-01-01T00:00:00Z", attachmentSku: "SCH-CHESS-101" });
    expect(note.object.attachment).toBeDefined();
    expect(pinningPlan(["hello"], 99)[0]!.replicas).toBe(10);
  });
});

describe("recommendations + personhood v2", () => {
  it("user sliders change ranking; explanations present", () => {
    const items = [
      { id: "local-new", ageHours: 1, helpfulVotes: 2, isLocal: true, authorIsAgent: false, authorSeenCount: 0 },
      { id: "global-helpful", ageHours: 48, helpfulVotes: 50, isLocal: false, authorIsAgent: false, authorSeenCount: 0 },
    ];
    const localFirst = recommend(items, { recency: 0.2, helpfulness: 0.1, local: 1, creatorDiversity: 0, agentContent: 0 });
    expect(localFirst[0]!.id).toBe("local-new");
    expect(localFirst[0]!.explanation).toContain("slider");
    const helpfulFirst = recommend(items, { recency: 0, helpfulness: 1, local: 0, creatorDiversity: 0, agentContent: 0 });
    expect(helpfulFirst[0]!.id).toBe("global-helpful");
  });
  it("duplicate nullifier zeroes the score", () => {
    expect(personhoodV2Score({ challengePassed: true, accountAgeDays: 365, uniqueDeviceAttestation: true, communityVouches: 3, duplicateNullifier: true }).score).toBe(0);
    expect(personhoodV2Score({ challengePassed: true, accountAgeDays: 365, uniqueDeviceAttestation: true, communityVouches: 3, duplicateNullifier: false }).tier).toBe("strong");
  });
});

describe("observability, security, portability", () => {
  it("budgets, flags, status", () => {
    expect(PERF_BUDGETS.homeInteractiveMs).toBe(2500);
    const checks = perfBudgetCheck({ homeInteractiveMs: 2000, shopSearchMs: 900 });
    expect(checks.find((c) => c.metric === "homeInteractiveMs")!.ok).toBe(true);
    expect(checks.find((c) => c.metric === "shopSearchMs")!.ok).toBe(false);
    expect(featureFlag({ flag: "x", enabled: false, rolloutPct: 100, userId: "u1" })).toBe(false);
    expect(featureFlag({ flag: "x", enabled: true, rolloutPct: 100, userId: "u1" })).toBe(true);
    expect(featureFlag({ flag: "x", enabled: true, rolloutPct: 0, userId: "u1" })).toBe(false);
    expect(statusPage([{ name: "api", up: true, latencyMs: 50 }, { name: "ws", up: false, latencyMs: 0 }]).overall).toBe("degraded");
  });
  it("security program is honest about bounty funding", () => {
    expect(SECURITY_PROGRAM.bugBounty.design).toContain("never promised cash");
    expect(SECURITY_PROGRAM.incidentResponse.length).toBeGreaterThanOrEqual(4);
  });
  it("export manifest and CSV escaping", () => {
    const manifest = exportManifest({ userId: "u1", counts: { posts: 3, orders: 2 } });
    expect(manifest.sections).toHaveLength(2);
    expect(toCsv([{ name: 'a,"b"', n: 1 }])).toBe('name,n\n"a,""b""",1');
    expect(toCsv([])).toBe("");
  });
});
