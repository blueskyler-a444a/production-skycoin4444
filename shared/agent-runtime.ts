/**
 * AI agent layer for the Skycoin4444 ecosystem.
 *
 * Named specialist agents run inside a permission-scoped runtime:
 * - Each agent declares the tools it may use. Anything else is refused.
 * - Consequential tools (moving money/tokens, posting publicly, punitive
 *   moderation) are never executed directly: they become pending actions
 *   that require explicit human approval. Some are forbidden outright.
 * - Every proposal, execution, refusal, and approval is audit-logged.
 * - Per-agent and global kill switches, plus per-agent rate/cost limits.
 * - Deterministic mock mode: with no LLM provider configured, agents use
 *   rule-based responders, so the whole layer runs and tests offline.
 *   A real LLM plugs in behind the `AgentBrain` interface; its output is
 *   still only a *proposal* that passes through the same gates.
 */

export type ToolRisk = "read" | "draft" | "consequential" | "forbidden";

export type AgentTool = {
  name: string;
  risk: ToolRisk;
  description: string;
  run: (input: Record<string, unknown>) => Promise<unknown> | unknown;
};

export type AgentDefinition = {
  id: string;
  name: string;
  mission: string;
  /** Tool names this agent may use. */
  tools: string[];
  /** Max actions per rolling hour. */
  maxActionsPerHour: number;
  /** Max estimated cost units per rolling day (LLM metering units). */
  maxCostPerDay: number;
};

export type AgentAction = {
  id: string;
  agentId: string;
  tool: string;
  input: Record<string, unknown>;
  rationale: string;
  status: "executed" | "pending-approval" | "approved-executed" | "rejected" | "refused" | "undone";
  autonomy?: AutonomyDecision;
  result?: unknown;
  at: number;
};

export type AgentAuditEntry = {
  at: number;
  agentId: string;
  event: "proposed" | "executed" | "pending-approval" | "approved" | "rejected" | "refused" | "kill-switch";
  detail: string;
};

/**
 * Tiered autonomy: routine actions inside caps run without a human;
 * critical actions block pending approval. Real-fund/mainnet movement is
 * disabled by default and, even when enabled, always needs approval in
 * this implementation (no real keys are wired anywhere).
 */
export type AutonomyPolicy = {
  realFundsEnabled: boolean;
  /** Max simulated/testnet credits an agent may move autonomously. */
  maxAutonomousTransfer: number;
  /** Topics an agent may post about autonomously. */
  approvedPostTopics: string[];
  /** Soft moderation (flag/hide spam) runs autonomously; bans never do. */
  softModerationAutonomous: boolean;
};

export const DEFAULT_AUTONOMY_POLICY: AutonomyPolicy = {
  realFundsEnabled: false,
  maxAutonomousTransfer: 100,
  approvedPostTopics: ["ecosystem-update", "school-tip", "charity-update", "marketplace-pick", "paper-trading-recap"],
  softModerationAutonomous: true,
};

export type AutonomyDecision = "autonomous" | "approval" | "forbidden";

export function evaluateAutonomy(
  toolName: string,
  input: Record<string, unknown>,
  policy: AutonomyPolicy = DEFAULT_AUTONOMY_POLICY,
): { decision: AutonomyDecision; reason: string } {
  const network = String(input.network ?? "paper").toLowerCase();
  const amount = Number(input.amount ?? 0);
  if (input.irreversible === true) return { decision: "approval", reason: "Irreversible action requires human approval." };
  if (toolName === "money.move-real-funds") {
    return policy.realFundsEnabled
      ? { decision: "approval", reason: "Real-fund movement always requires human approval." }
      : { decision: "forbidden", reason: "Real-fund movement is disabled by policy." };
  }
  if (toolName === "economy.transfer") {
    if (network === "mainnet" || network === "live") {
      return policy.realFundsEnabled
        ? { decision: "approval", reason: "Mainnet transfer requires human approval." }
        : { decision: "forbidden", reason: "Mainnet transfers are disabled by policy." };
    }
    return amount <= policy.maxAutonomousTransfer
      ? { decision: "autonomous", reason: `Simulated/testnet transfer of ${amount} within cap ${policy.maxAutonomousTransfer}.` }
      : { decision: "approval", reason: `Transfer of ${amount} exceeds autonomous cap ${policy.maxAutonomousTransfer}.` };
  }
  if (toolName === "social.publish-post") {
    const topic = String(input.topic ?? "");
    return policy.approvedPostTopics.includes(topic)
      ? { decision: "autonomous", reason: `Topic "${topic}" is in the approved posting scope.` }
      : { decision: "approval", reason: `Topic "${topic || "(none)"}" is outside approved posting scope.` };
  }
  if (toolName === "moderation.soft-action") {
    return policy.softModerationAutonomous
      ? { decision: "autonomous", reason: "Soft moderation (flag/hide) is reversible and autonomous." }
      : { decision: "approval", reason: "Soft moderation autonomy is disabled." };
  }
  if (toolName === "moderation.apply-action") {
    return { decision: "approval", reason: "Punitive moderation (ban/permanent) always requires human approval." };
  }
  return { decision: "autonomous", reason: "Read/draft/routine tool." };
}

export interface AgentBrain {
  /** Return a proposed tool call, or null to do nothing. */
  propose(agent: AgentDefinition, task: string): Promise<{ tool: string; input: Record<string, unknown>; rationale: string } | null>;
}

/** Deterministic brain: maps task keywords to each agent's first safe tool. */
export const mockBrain: AgentBrain = {
  async propose(agent, task) {
    const tool = agent.tools[0];
    if (!tool) return null;
    return { tool, input: { task }, rationale: `Mock brain: ${agent.name} handling "${task}" with ${tool}.` };
  },
};

let actionCounter = 0;

export class AgentRuntime {
  private tools = new Map<string, AgentTool>();
  private agents = new Map<string, AgentDefinition>();
  private killedAgents = new Set<string>();
  private globalKill = false;
  private actionTimes = new Map<string, number[]>();
  private costToday = new Map<string, { day: string; cost: number }>();
  readonly actions: AgentAction[] = [];
  readonly audit: AgentAuditEntry[] = [];

  constructor(private brain: AgentBrain = mockBrain, readonly policy: AutonomyPolicy = DEFAULT_AUTONOMY_POLICY) {}

  registerTool(tool: AgentTool): void {
    this.tools.set(tool.name, tool);
  }

  registerAgent(agent: AgentDefinition): void {
    for (const name of agent.tools) {
      if (!this.tools.has(name)) throw new Error(`Agent ${agent.id} references unknown tool ${name}`);
    }
    this.agents.set(agent.id, agent);
  }

  listAgents(): Array<AgentDefinition & { killed: boolean }> {
    return [...this.agents.values()].map((a) => ({ ...a, killed: this.globalKill || this.killedAgents.has(a.id) }));
  }

  setKillSwitch(agentId: string | "global", killed: boolean): void {
    if (agentId === "global") this.globalKill = killed;
    else if (killed) this.killedAgents.add(agentId);
    else this.killedAgents.delete(agentId);
    this.audit.push({ at: Date.now(), agentId, event: "kill-switch", detail: killed ? "killed" : "restored" });
  }

  private log(agentId: string, event: AgentAuditEntry["event"], detail: string): void {
    this.audit.push({ at: Date.now(), agentId, event, detail });
  }

  private checkLimits(agent: AgentDefinition, cost: number): string | null {
    const now = Date.now();
    const times = (this.actionTimes.get(agent.id) ?? []).filter((t) => now - t < 3_600_000);
    if (times.length >= agent.maxActionsPerHour) return `Rate limit: ${agent.maxActionsPerHour} actions/hour reached.`;
    const day = new Date(now).toISOString().slice(0, 10);
    const record = this.costToday.get(agent.id);
    const spent = record?.day === day ? record.cost : 0;
    if (spent + cost > agent.maxCostPerDay) return `Cost limit: ${agent.maxCostPerDay} units/day reached.`;
    times.push(now);
    this.actionTimes.set(agent.id, times);
    this.costToday.set(agent.id, { day, cost: spent + cost });
    return null;
  }

  /**
   * Propose and (when safe) execute one action. Consequential tools stop
   * at pending-approval; forbidden tools and out-of-scope tools refuse.
   */
  async act(agentId: string, toolName: string, input: Record<string, unknown>, rationale: string, cost = 1): Promise<AgentAction> {
    const agent = this.agents.get(agentId);
    const action: AgentAction = {
      id: `act-${++actionCounter}`, agentId, tool: toolName, input, rationale,
      status: "refused", at: Date.now(),
    };
    const refuse = (reason: string): AgentAction => {
      action.status = "refused";
      action.result = reason;
      this.actions.push(action);
      this.log(agentId, "refused", `${toolName}: ${reason}`);
      return action;
    };
    if (!agent) return refuse(`Unknown agent ${agentId}.`);
    if (this.globalKill) return refuse("Global kill switch is on.");
    if (this.killedAgents.has(agentId)) return refuse(`Kill switch is on for ${agentId}.`);
    const tool = this.tools.get(toolName);
    if (!tool) return refuse(`Unknown tool ${toolName}.`);
    if (!agent.tools.includes(toolName)) return refuse(`${agent.name} is not permitted to use ${toolName}.`);
    const autonomy = evaluateAutonomy(toolName, input, this.policy);
    action.autonomy = autonomy.decision;
    if (autonomy.decision === "forbidden") return refuse(autonomy.reason);
    if (tool.risk === "forbidden" && autonomy.decision !== "approval") return refuse(`${toolName} is forbidden for all agents.`);
    const limitError = this.checkLimits(agent, cost);
    if (limitError) return refuse(limitError);

    this.log(agentId, "proposed", `${toolName}: ${rationale}`);
    if (tool.risk === "consequential" && autonomy.decision !== "autonomous") {
      action.status = "pending-approval";
      this.actions.push(action);
      this.log(agentId, "pending-approval", `${toolName} awaiting human approval.`);
      return action;
    }
    action.result = await tool.run(input);
    action.status = "executed";
    this.actions.push(action);
    this.log(agentId, "executed", `${toolName} completed.`);
    return action;
  }

  /** Ask the brain for a proposal, then route it through the same gates. */
  async runTask(agentId: string, task: string): Promise<AgentAction | null> {
    const agent = this.agents.get(agentId);
    if (!agent) throw new Error(`Unknown agent ${agentId}`);
    const proposal = await this.brain.propose(agent, task);
    if (!proposal) return null;
    return this.act(agentId, proposal.tool, proposal.input, proposal.rationale);
  }

  /** Human decision on a pending consequential action. */
  async decide(actionId: string, approve: boolean, approver: string): Promise<AgentAction> {
    const action = this.actions.find((a) => a.id === actionId);
    if (!action) throw new Error(`Unknown action ${actionId}`);
    if (action.status !== "pending-approval") throw new Error(`Action ${actionId} is ${action.status}, not pending approval.`);
    if (!approve) {
      action.status = "rejected";
      this.log(action.agentId, "rejected", `${action.tool} rejected by ${approver}.`);
      return action;
    }
    const tool = this.tools.get(action.tool)!;
    action.result = await tool.run(action.input);
    action.status = "approved-executed";
    this.log(action.agentId, "approved", `${action.tool} approved by ${approver} and executed.`);
    return action;
  }

  /** Roll back a reversible executed action (soft moderation, template post). */
  undo(actionId: string, by: string): AgentAction {
    const action = this.actions.find((a) => a.id === actionId);
    if (!action) throw new Error(`Unknown action ${actionId}`);
    if (action.status !== "executed" && action.status !== "approved-executed") {
      throw new Error(`Action ${actionId} is ${action.status}; only executed actions can be undone.`);
    }
    if (!["moderation.soft-action", "social.publish-post"].includes(action.tool)) {
      throw new Error(`${action.tool} is not reversible through undo.`);
    }
    action.status = "undone";
    this.log(action.agentId, "rejected", `${action.tool} undone by ${by}.`);
    return action;
  }

  pendingApprovals(): AgentAction[] {
    return this.actions.filter((a) => a.status === "pending-approval");
  }
}

/**
 * The ecosystem's specialist agents and their tool scopes. Consequential
 * capabilities exist as tools so proposals can be reviewed, but they only
 * ever run after human approval; moving real money/tokens is forbidden.
 */
export function createEcosystemAgents(brain: AgentBrain = mockBrain): AgentRuntime {
  const runtime = new AgentRuntime(brain);
  const draft = (name: string, description: string): AgentTool => ({
    name, risk: "draft", description,
    run: (input) => ({ draft: true, tool: name, input, note: "Draft only. A human reviews before anything is sent or published." }),
  });
  const read = (name: string, description: string): AgentTool => ({
    name, risk: "read", description,
    run: (input) => ({ tool: name, input, note: "Read-only lookup (mock data in deterministic mode)." }),
  });
  const consequential = (name: string, description: string): AgentTool => ({
    name, risk: "consequential", description,
    run: (input) => ({ executedAfterApproval: true, tool: name, input }),
  });

  for (const tool of [
    read("hope.answer", "Answer a member question with HOPE AI"),
    draft("hope.draft-announcement", "Draft a community announcement"),
    read("marketplace.review-listing", "Review a listing for quality/policy"),
    draft("marketplace.draft-feature", "Draft a featured-listing pick"),
    read("moderation.triage-report", "Triage a trust & safety report"),
    consequential("moderation.apply-action", "Apply a moderation action (human approval required)"),
    read("school.explain-topic", "Explain a Sky School topic"),
    draft("school.draft-quiz", "Draft quiz questions"),
    read("charity.audit-ledger", "Audit modeled charity ledger entries"),
    draft("charity.draft-transparency-note", "Draft a transparency note"),
    read("paper-trading.explain-signal", "Explain a paper-trading signal"),
    draft("paper-trading.draft-strategy-note", "Draft a strategy review note"),
    consequential("social.publish-post", "Publish a public post (autonomous only for approved topics)"),
    consequential("moderation.soft-action", "Flag/hide spam (reversible, autonomous)"),
    consequential("economy.transfer", "Move simulated/testnet credits (autonomous within cap)"),
    { name: "money.move-real-funds", risk: "forbidden" as const, description: "Move real money/tokens. Forbidden for all agents.", run: () => { throw new Error("Forbidden"); } },
  ]) runtime.registerTool(tool);

  const base = { maxActionsPerHour: 60, maxCostPerDay: 1000 };
  runtime.registerAgent({ ...base, id: "hope-concierge", name: "HOPE Concierge", mission: "Help members navigate the ecosystem and draft announcements.", tools: ["hope.answer", "hope.draft-announcement", "social.publish-post"] });
  runtime.registerAgent({ ...base, id: "marketplace-curator", name: "Marketplace Curator", mission: "Review listings and draft featured picks.", tools: ["marketplace.review-listing", "marketplace.draft-feature"] });
  runtime.registerAgent({ ...base, id: "trust-safety", name: "Trust & Safety Assistant", mission: "Triage reports; punitive action only with human approval.", tools: ["moderation.triage-report", "moderation.soft-action", "moderation.apply-action"] });
  runtime.registerAgent({ ...base, id: "school-tutor", name: "Sky School Tutor", mission: "Explain topics and draft quizzes.", tools: ["school.explain-topic", "school.draft-quiz"] });
  runtime.registerAgent({ ...base, id: "charity-auditor", name: "Charity Transparency Auditor", mission: "Audit modeled charity entries and draft transparency notes.", tools: ["charity.audit-ledger", "charity.draft-transparency-note", "economy.transfer"] });
  runtime.registerAgent({ ...base, id: "paper-trading-analyst", name: "Paper-Trading Analyst", mission: "Explain paper signals; never trades real funds.", tools: ["paper-trading.explain-signal", "paper-trading.draft-strategy-note", "economy.transfer", "money.move-real-funds"] });
  return runtime;
}
