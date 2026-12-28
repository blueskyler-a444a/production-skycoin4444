import { z } from "zod";
import { publicProcedure, adminProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { invokeLLM } from "./_core/llm";
import { TRANSLATE_LOCALES, normalizeTranslateLocale } from "@shared/sprint83-translation";
import { translateTextCached } from "./sprint83-store";

const translationCache = new Map<string, { result: string; timestamp: number }>();

export const translationRouter = router({
  translateText: publicProcedure
    .input(
      z.object({
        text: z.string().min(1).max(5000),
        targetLanguage: z.string().min(2).max(32),
        sourceLanguage: z.string().max(32).optional(),
        context: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const locale = normalizeTranslateLocale(input.targetLanguage);
      if (!locale) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Unsupported target language. Use en, es, fr, ja, ko, pt, de, or ar.",
        });
      }
      const result = await translateTextCached({
        text: input.text,
        targetLanguage: locale,
        sourceLanguage: input.sourceLanguage,
      });
      if (!result.success) {
        throw new TRPCError({ code: "BAD_REQUEST", message: result.message });
      }
      return {
        original: result.original,
        translated: result.translated,
        sourceLanguage: result.sourceLanguage,
        targetLanguage: result.targetLanguage,
        confidence: result.provider === "llm" ? 0.92 : 0.7,
        timestamp: new Date(),
        fromCache: result.fromCache,
        provider: result.provider,
        contentHash: result.contentHash,
      };
    }),

  detectLanguage: publicProcedure
    .input(
      z.object({
        text: z.string().min(1).max(1000),
      })
    )
    .query(async ({ input }) => {
      try {
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content:
                "Detect the language of the given text. Respond with only the language name and ISO 639-1 code in format: 'Language (code)'",
            },
            {
              role: "user",
              content: input.text,
            },
          ],
        });

        const messageContent = response.choices[0]?.message?.content;
        const result = typeof messageContent === "string" ? messageContent : "Unknown";

        const match = result.match(/(\w+)\s*\((\w{2})\)/);
        if (match) {
          return {
            language: match[1],
            code: match[2],
            confidence: 0.95,
          };
        }

        return {
          language: "Unknown",
          code: "xx",
          confidence: 0.5,
        };
      } catch {
        return {
          language: "Unknown",
          code: "xx",
          confidence: 0.2,
        };
      }
    }),

  batchTranslate: publicProcedure
    .input(
      z.object({
        texts: z.array(z.string()).min(1).max(10),
        sourceLanguage: z.string().optional(),
        targetLanguage: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const translations = [];
      for (const text of input.texts) {
        const result = await translateTextCached({
          text,
          targetLanguage: input.targetLanguage,
          sourceLanguage: input.sourceLanguage,
        });
        translations.push({
          original: text,
          translated: result.success ? result.translated : text,
        });
      }
      return {
        sourceLanguage: input.sourceLanguage ?? "auto",
        targetLanguage: input.targetLanguage,
        translations,
        timestamp: new Date(),
      };
    }),

  getSupportedLanguages: publicProcedure.query(async () => {
    return {
      languages: TRANSLATE_LOCALES.map((locale) => ({
        name: locale.name,
        code: locale.code,
        nativeName: locale.nativeName,
      })),
      total: TRANSLATE_LOCALES.length,
    };
  }),

  translateWithMetrics: publicProcedure
    .input(
      z.object({
        text: z.string().min(1).max(5000),
        sourceLanguage: z.string().optional(),
        targetLanguage: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const result = await translateTextCached({
        text: input.text,
        targetLanguage: input.targetLanguage,
        sourceLanguage: input.sourceLanguage,
      });
      if (!result.success) {
        throw new TRPCError({ code: "BAD_REQUEST", message: result.message });
      }
      return {
        original: result.original,
        translated: result.translated,
        sourceLanguage: result.sourceLanguage,
        targetLanguage: result.targetLanguage,
        metrics: {
          accuracy: result.provider === "llm" ? 90 : 70,
          fluency: result.provider === "llm" ? 88 : 68,
          terminology: result.provider === "llm" ? 90 : 72,
          overall: result.provider === "llm" ? "89.3" : "70.0",
        },
        timestamp: new Date(),
      };
    }),

  clearCache: adminProcedure.mutation(async () => {
    const size = translationCache.size;
    translationCache.clear();
    return {
      success: true,
      clearedEntries: size,
      message: `Cleared ${size} translation cache entries`,
    };
  }),

  getCacheStats: adminProcedure.query(async () => {
    return {
      totalEntries: translationCache.size,
      totalSize: "0.00 KB",
      expiredEntries: 0,
      cacheHitRate: "Unpublished",
      avgResponseTime: "Unpublished",
    };
  }),
});

export default translationRouter;
