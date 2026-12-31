/**
 * HOPE AI request metering boundary.
 * Stores usage metadata only: never prompts, completions, API keys, or wallet data.
 */
import { randomUUID } from "node:crypto";
import { getDb } from "../db";
import { hopeAiUsageEvents } from "../../drizzle/schema-extended";
import type { HopeAiProvider, HopeAiRequest, HopeAiResponse } from "./hope-ai-provider";

export class HopeAiUsageLedgerError extends Error {
  constructor(message = "HOPE AI usage could not be durably recorded") {
    super(message);
    this.name = "HopeAiUsageLedgerError";
  }
}

type MeteringDependencies = {
  getDatabase: () => Promise<any>;
  usageTable: unknown;
  provider: HopeAiProvider;
  newRequestId?: () => string;
};

export function createMeteredHopeAiService(deps: MeteringDependencies) {
  return {
    async generate(request: HopeAiRequest, options: { userId?: number | null; feature?: string } = {}): Promise<HopeAiResponse> {
      const userId = options.userId ?? null;
      const feature = options.feature ?? "chat";
      if (userId !== null && (!Number.isSafeInteger(userId) || userId < 1)) {
        throw new Error("HOPE AI userId must be a positive safe integer");
      }
      if (!/^[a-z][a-z0-9_-]{0,31}$/.test(feature)) {
        throw new Error("HOPE AI feature must be a lowercase identifier of at most 32 characters");
      }

      // Verify persistence is available before making a potentially billable call.
      const database = await deps.getDatabase();
      if (!database) throw new HopeAiUsageLedgerError("HOPE AI usage database is unavailable");

      const response = await deps.provider.generate({ ...request, requestId: request.requestId || (deps.newRequestId ?? randomUUID)() });
      const values = {
        requestId: response.requestId || (deps.newRequestId ?? randomUUID)(),
        userId,
        feature,
        provider: response.provider.slice(0, 32),
        model: response.model.slice(0, 96),
        inputTokens: response.usage.inputTokens,
        outputTokens: response.usage.outputTokens,
        totalTokens: response.usage.totalTokens,
        latencyMs: Math.max(0, Math.floor(response.latencyMs)),
      };
      if (![values.inputTokens, values.outputTokens, values.totalTokens, values.latencyMs].every(Number.isSafeInteger)
        || values.inputTokens < 0 || values.outputTokens < 0 || values.totalTokens !== values.inputTokens + values.outputTokens) {
        throw new HopeAiUsageLedgerError("HOPE AI provider returned invalid usage metadata");
      }
      try {
        await database.insert(deps.usageTable).values(values);
      } catch {
        // Do not return an answer as successfully metered if the durable write failed.
        throw new HopeAiUsageLedgerError();
      }
      return response;
    },
  };
}

const productionService = createMeteredHopeAiService({
  getDatabase: getDb,
  usageTable: hopeAiUsageEvents,
  provider: {
    id: "configured",
    async generate(request) {
      const { createHopeAiProviderFromEnv } = await import("./hope-ai-provider");
      return createHopeAiProviderFromEnv().generate(request);
    },
  },
});

export function generateMeteredHopeAiResponse(
  request: HopeAiRequest,
  options: { userId?: number | null; feature?: string } = {},
): Promise<HopeAiResponse> {
  return productionService.generate(request, options);
}
