import { z } from 'zod';
import { publicProcedure, router } from './_core/trpc';

const UNPUBLISHED_REPLY =
  'This unused AI preview does not invent feedback scores, market share, trading signals, analytics, or support tickets.';

// Quarantined canned engine. Live AI chat uses the routers.ts ai router.
export const realAIEngine = {
  conversationMemory: new Map<string, Array<{ role: string; content: string }>>(),

  initializeConversation(userId: string) {
    if (!this.conversationMemory.has(userId)) {
      this.conversationMemory.set(userId, []);
    }
  },

  addToMemory(userId: string, role: 'user' | 'assistant', content: string) {
    this.initializeConversation(userId);
    const history = this.conversationMemory.get(userId)!;
    history.push({ role, content });
    if (history.length > 20) {
      history.shift();
    }
  },

  getHistory(userId: string) {
    return this.conversationMemory.get(userId) || [];
  },

  async generateIntelligentResponse(
    userId: string,
    userMessage: string,
    _context: {
      platform?: string;
      engine?: string;
      userRole?: string;
      recentActions?: string[];
    }
  ): Promise<string> {
    this.initializeConversation(userId);
    this.addToMemory(userId, 'user', userMessage);
    this.addToMemory(userId, 'assistant', UNPUBLISHED_REPLY);
    return UNPUBLISHED_REPLY;
  },

  analyzeIntent(_message: string): string {
    return 'general';
  },

  generateFeedbackResponse(_message: string, _context: unknown): string {
    return UNPUBLISHED_REPLY;
  },

  generateRoadmapResponse(_message: string, _context: unknown): string {
    return UNPUBLISHED_REPLY;
  },

  generateMarketResponse(_message: string, _context: unknown): string {
    return UNPUBLISHED_REPLY;
  },

  generateTradingResponse(_message: string, _context: unknown): string {
    return 'Trading is unavailable in this preview. No verified market-data source, broker, or order-execution integration is connected.';
  },

  generateHelpResponse(_message: string, _context: unknown): string {
    return UNPUBLISHED_REPLY;
  },

  generateAnalyticsResponse(_message: string, _context: unknown): string {
    return 'Analytics are not connected to verified production data in this preview.';
  },

  generateGeneralResponse(_message: string, _context: unknown): string {
    return UNPUBLISHED_REPLY;
  },

  clearHistory(userId: string) {
    this.conversationMemory.delete(userId);
  },
};

export const aiRouter = router({
  chat: publicProcedure
    .input(z.object({
      userId: z.string(),
      message: z.string(),
      context: z.object({
        platform: z.string().optional(),
        engine: z.string().optional(),
        userRole: z.string().optional(),
        recentActions: z.array(z.string()).optional(),
      }).optional(),
    }))
    .mutation(async ({ input }: { input: { userId: string; message: string; context?: Record<string, unknown> } }) => {
      const response = await realAIEngine.generateIntelligentResponse(
        input.userId,
        input.message,
        input.context || {}
      );

      return {
        success: true,
        response,
        timestamp: new Date(),
        unpublished: true,
      };
    }),

  getHistory: publicProcedure
    .input(z.object({ userId: z.string() }))
    .query(({ input }: { input: { userId: string } }) => {
      return {
        history: realAIEngine.getHistory(input.userId),
        count: realAIEngine.getHistory(input.userId).length,
      };
    }),

  clearHistory: publicProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(({ input }: { input: { userId: string } }) => {
      realAIEngine.clearHistory(input.userId);
      return { success: true };
    }),

  getCapabilities: publicProcedure
    .query(() => {
      return {
        capabilities: [] as string[],
        models: [] as string[],
        unpublished: true,
        message: 'Canned AI capability claims are unpublished.',
      };
    }),
});
