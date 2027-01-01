import { describe, expect, it } from "vitest";
import { createEcosystemAgents } from "./agent-runtime";

describe("ecosystem agent runtime", () => {
  it("registers the six specialist agents", () => {
    const runtime = createEcosystemAgents();
    expect(runtime.listAgents().map((a) => a.id)).toEqual([
      "hope-concierge", "marketplace-curator", "trust-safety",
      "school-tutor", "charity-auditor", "paper-trading-analyst",
    ]);
  });

  it("enforces permission scoping", async () => {
    const runtime = createEcosystemAgents();
    const ok = await runtime.act("school-tutor", "school.explain-topic", { topic: "fractions" }, "help a student");
    expect(ok.status).toBe("executed");
    const denied = await runtime.act("school-tutor", "moderation.apply-action", {}, "not my job");
    expect(denied.status).toBe("refused");
    expect(String(denied.result)).toMatch(/not permitted/);
  });

  it("consequential actions wait for human approval", async () => {
    const runtime = createEcosystemAgents();
    const pending = await runtime.act("trust-safety", "moderation.apply-action", { userId: "u1" }, "spam report");
    expect(pending.status).toBe("pending-approval");
    expect(runtime.pendingApprovals()).toHaveLength(1);
    const rejected = await runtime.decide(pending.id, false, "skyler");
    expect(rejected.status).toBe("rejected");

    const pending2 = await runtime.act("hope-concierge", "social.publish-post", { text: "hi" }, "announcement");
    const approved = await runtime.decide(pending2.id, true, "skyler");
    expect(approved.status).toBe("approved-executed");
    await expect(runtime.decide(pending2.id, true, "skyler")).rejects.toThrow(/not pending/);
  });

  it("forbidden money movement refuses even for the trading analyst", async () => {
    const runtime = createEcosystemAgents();
    const action = await runtime.act("paper-trading-analyst", "money.move-real-funds", { amount: 1 }, "no");
    expect(action.status).toBe("refused");
    expect(String(action.result)).toMatch(/disabled by policy/);
  });

  it("kill switches work per agent and globally, with audit entries", async () => {
    const runtime = createEcosystemAgents();
    runtime.setKillSwitch("charity-auditor", true);
    expect((await runtime.act("charity-auditor", "charity.audit-ledger", {}, "audit")).status).toBe("refused");
    expect((await runtime.act("hope-concierge", "hope.answer", {}, "hi")).status).toBe("executed");
    runtime.setKillSwitch("global", true);
    expect((await runtime.act("hope-concierge", "hope.answer", {}, "hi")).status).toBe("refused");
    runtime.setKillSwitch("global", false);
    runtime.setKillSwitch("charity-auditor", false);
    expect((await runtime.act("charity-auditor", "charity.audit-ledger", {}, "audit")).status).toBe("executed");
    expect(runtime.audit.filter((e) => e.event === "kill-switch")).toHaveLength(4);
  });

  it("rate and cost limits refuse excess actions", async () => {
    const runtime = createEcosystemAgents();
    // Cost: one huge-cost action exceeds the daily budget.
    const pricey = await runtime.act("hope-concierge", "hope.answer", {}, "expensive", 100_000);
    expect(pricey.status).toBe("refused");
    expect(String(pricey.result)).toMatch(/Cost limit/);
  });

  it("mock brain runs tasks deterministically without LLM keys", async () => {
    const runtime = createEcosystemAgents();
    const action = await runtime.runTask("marketplace-curator", "review the new listings");
    expect(action?.status).toBe("executed");
    expect(action?.tool).toBe("marketplace.review-listing");
    expect(runtime.audit.some((e) => e.event === "executed")).toBe(true);
  });
});
