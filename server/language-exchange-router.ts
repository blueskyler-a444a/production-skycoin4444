import { isFinancialMasterOverride } from "@shared/token-features";
import { router, protectedProcedure, publicProcedure } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { count, eq } from "drizzle-orm";
import { getDb, getUserById } from "./db";
import {
  languagePartners,
  practiceSessions,
  progressTracking,
  teacherProfiles,
  translationBounties,
} from "../drizzle/schema";
import {
  completeBounty as persistBounty,
  completePracticeSession,
  createPracticeSession,
  getBounties as listStoredBounties,
  getFavoritePartners,
  getLanguagePartner,
  getLanguagePartners,
  getPracticeSessions,
  getProgress,
  removeFavoritePartner,
  saveFavoritePartner,
} from "./db-language-exchange";

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(String) : [value];
    } catch {
      return [value];
    }
  }
  return [];
}

function parseId(value: string, label: string): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: `Invalid ${label}` });
  }
  return id;
}

async function requireDb() {
  const db = await getDb();
  if (!db) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Database connection failed",
    });
  }
  return db;
}

async function mapPartner(row: typeof languagePartners.$inferSelect) {
  const user = await getUserById(row.userId);
  const learning = asStringArray(row.learningLanguages);
  return {
    id: String(row.id),
    userId: row.userId,
    name: user?.displayName || user?.name || user?.username || `Partner ${row.id}`,
    nativeLang: row.nativeLanguage,
    learningLang: learning[0] || "",
    learningLanguages: learning,
    proficiency: row.proficiencyLevel,
    bio: row.bio || "",
    avatar: user?.avatar || "",
    sessionsCompleted: row.sessionCount,
    rating: Number(row.rating || 0),
    availability: row.availability || "",
    interests: asStringArray(row.interests),
    location: user?.location || "",
    joinedDate: row.createdAt,
  };
}

async function getPartnerById(partnerId: number) {
  const db = await requireDb();
  const rows = await db.select().from(languagePartners).where(eq(languagePartners.id, partnerId)).limit(1);
  return rows[0];
}

export const languageExchangeRouter = router({
  getFavorites: protectedProcedure.query(async ({ ctx }) => {
    const rows = await getFavoritePartners(ctx.user.id);
    return rows.map((row: { partner: typeof languagePartners.$inferSelect }) => ({
      partnerId: String(row.partner.id),
      savedAt: row.partner.updatedAt,
    }));
  }),

  saveFavorite: protectedProcedure
    .input(z.object({ partnerId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const partnerId = parseId(input.partnerId, "partner");
      const partner = await getPartnerById(partnerId);
      if (!partner) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Language partner is not stored" });
      }
      await saveFavoritePartner(ctx.user.id, partnerId);
      return { success: true, message: "Partner added to favorites" };
    }),

  removeFavorite: protectedProcedure
    .input(z.object({ partnerId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await removeFavoritePartner(ctx.user.id, parseId(input.partnerId, "partner"));
      return { success: true, message: "Partner removed from favorites" };
    }),

  getPartners: publicProcedure
    .input(
      z.object({
        learningLang: z.string().optional(),
        nativeLang: z.string().optional(),
        limit: z.number().default(20),
      })
    )
    .query(async ({ input }) => {
      const rows = await getLanguagePartners({
        language: input.learningLang,
        limit: input.limit,
      });
      const partners = [];
      for (const row of rows) {
        if (input.nativeLang && row.nativeLanguage !== input.nativeLang) continue;
        partners.push(await mapPartner(row));
      }
      return partners;
    }),

  requestSession: protectedProcedure
    .input(
      z.object({
        partnerId: z.string(),
        learningLang: z.string().optional(),
        nativeLang: z.string().optional(),
        preferredTime: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const partner = await getPartnerById(parseId(input.partnerId, "partner"));
      if (!partner) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Language partner is not stored" });
      }
      if (partner.userId === ctx.user.id) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "You cannot request a practice session with your own profile." });
      }
      await createPracticeSession({
        studentId: ctx.user.id,
        teacherId: partner.userId,
        sourceLanguage: input.nativeLang || partner.nativeLanguage,
        targetLanguage: input.learningLang || asStringArray(partner.learningLanguages)[0] || partner.nativeLanguage,
        topic: input.preferredTime,
        scheduledAt: new Date(),
      });
      return {
        status: "scheduled",
        partnerId: String(partner.id),
        createdAt: new Date(),
        message: "Practice session stored.",
      };
    }),

  getSessions: protectedProcedure.query(async ({ ctx }) => {
    const rows = await getPracticeSessions(ctx.user.id, "student");
    const teacherRows = await getPracticeSessions(ctx.user.id, "teacher");
    const combined = [...rows, ...teacherRows];
    const sessions = [];
    for (const row of combined) {
      const partnerUserId = row.studentId === ctx.user.id ? row.teacherId : row.studentId;
      const partner = await getUserById(partnerUserId);
      sessions.push({
        id: String(row.id),
        partnerId: String(partnerUserId),
        partnerName: partner?.displayName || partner?.name || partner?.username || `User ${partnerUserId}`,
        language: row.targetLanguage,
        topic: row.topic || "",
        duration: row.duration || 0,
        scheduledAt: row.scheduledAt,
        status: row.status === "in_progress" ? "active" : row.status,
        rating: row.rating ?? undefined,
        notes: row.notes || row.feedback || undefined,
      });
    }
    return sessions;
  }),

  getProficiency: protectedProcedure
    .input(z.object({ language: z.string() }))
    .query(async ({ ctx, input }) => {
      const row = await getProgress(ctx.user.id, input.language);
      if (!row) {
        return {
          language: input.language,
          stored: false,
          level: null,
          wordsLearned: 0,
          hoursSpent: 0,
          streakDays: 0,
          lastPractice: null,
        };
      }
      return {
        language: row.language,
        stored: true,
        level: row.skillLevel,
        wordsLearned: row.wordsLearned,
        hoursSpent: Math.round((row.totalMinutes || 0) / 60),
        streakDays: row.dailyStreak,
        lastPractice: row.lastActivityAt,
      };
    }),

  getProgressList: protectedProcedure.query(async ({ ctx }) => {
    const db = await requireDb();
    return db.select().from(progressTracking).where(eq(progressTracking.userId, ctx.user.id));
  }),

  logSession: protectedProcedure
    .input(
      z.object({
        partnerId: z.string(),
        language: z.string(),
        durationMinutes: z.number().int().min(1).max(480),
        topicsDiscussed: z.array(z.string().trim().min(1).max(80)).max(10),
        rating: z.number().int().min(1).max(5),
        notes: z.string().trim().max(2000).optional(),
        sessionId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!input.sessionId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "A stored session id is required to log practice.",
        });
      }
      const sessionId = parseId(input.sessionId, "session");
      const db = await requireDb();
      const rows = await db.select().from(practiceSessions).where(eq(practiceSessions.id, sessionId)).limit(1);
      const session = rows[0];
      if (!session || (session.studentId !== ctx.user.id && session.teacherId !== ctx.user.id)) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Practice session is not stored for this account" });
      }
      const partnerUserId = session.studentId === ctx.user.id ? session.teacherId : session.studentId;
      if (partnerUserId !== parseId(input.partnerId, "partner")) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "The selected partner does not belong to this practice session." });
      }
      if (input.language !== session.targetLanguage && input.language !== session.sourceLanguage) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "The selected language does not belong to this practice session." });
      }
      if (session.status === "completed" || session.status === "cancelled") {
        throw new TRPCError({ code: "CONFLICT", message: "This practice session is already closed." });
      }
      await completePracticeSession(sessionId, {
        endedAt: new Date(),
        duration: input.durationMinutes,
        rating: input.rating,
        feedback: input.notes,
      });
      return {
        sessionId: String(sessionId),
        xpEarned: 0,
        skyReward: 0,
        message: "Practice session stored. Token rewards stay disabled while financial features are off.",
      };
    }),

  getStats: publicProcedure.query(async () => {
    const db = await requireDb();
    const [partners] = await db.select({ value: count() }).from(languagePartners);
    const [sessions] = await db.select({ value: count() }).from(practiceSessions);
    const [teachers] = await db.select({ value: count() }).from(teacherProfiles);
    const [bounties] = await db.select({ value: count() }).from(translationBounties);
    const [progress] = await db.select({ value: count() }).from(progressTracking);
    return {
      totalPartners: Number(partners?.value || 0),
      totalSessions: Number(sessions?.value || 0),
      totalTeachers: Number(teachers?.value || 0),
      totalBounties: Number(bounties?.value || 0),
      totalProgressRows: Number(progress?.value || 0),
      totalHours: 0,
      languagesLearning: 0,
      languagesTeaching: 0,
      currentStreak: 0,
      totalXP: 0,
      totalSKYEarned: 0,
      averageRating: 0,
      partnersConnected: Number(partners?.value || 0),
    };
  }),

  getBounties: publicProcedure
    .input(z.object({ language: z.string().optional(), limit: z.number().default(10) }))
    .query(async ({ input }) => {
      const rows = await listStoredBounties({
        language: input.language,
        limit: input.limit,
      });
      return rows
        .filter((row: typeof translationBounties.$inferSelect) =>
          input.language ? row.targetLanguage === input.language || row.sourceLanguage === input.language : true
        )
        .map((row: typeof translationBounties.$inferSelect) => ({
          id: String(row.id),
          title: row.content.slice(0, 80),
          sourceLanguage: row.sourceLanguage,
          targetLanguage: row.targetLanguage,
          wordCount: row.content.trim() ? row.content.trim().split(/\s+/).length : 0,
          reward: 0,
          storedReward: row.reward,
          difficulty: row.difficulty,
          deadline: row.createdAt,
          status: row.status === "cancelled" ? "review" : row.status,
          description: row.content,
        }));
    }),

  completeBounty: protectedProcedure
    .input(
      z.object({
        bountyId: z.string(),
        translatedText: z.string(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const bountyId = parseId(input.bountyId, "bounty");
      const db = await requireDb();
      const rows = await db.select().from(translationBounties).where(eq(translationBounties.id, bountyId)).limit(1);
      if (!rows[0]) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Translation bounty is not stored" });
      }
      await persistBounty(bountyId, ctx.user.id, input.translatedText, 0);
      return {
        bountyId: String(bountyId),
        status: "submitted",
        reward: 0,
        xpEarned: 0,
        message: "Translation stored. Token rewards stay disabled while financial features are off.",
      };
    }),

  getTeachingOpportunities: publicProcedure
    .input(z.object({ language: z.string().optional(), limit: z.number().default(10) }))
    .query(async ({ input }) => {
      const db = await requireDb();
      const rows = await db.select().from(teacherProfiles).limit(input.limit);
      const opportunities = [];
      for (const row of rows) {
        if (input.language && row.language !== input.language) continue;
        const user = await getUserById(row.userId);
        opportunities.push({
          id: String(row.id),
          studentName: user?.displayName || user?.name || user?.username || `Teacher ${row.id}`,
          studentLevel: row.proficiency,
          language: row.language,
          topicRequest: row.bio || "",
          sessionDuration: 0,
          reward: 0,
          urgency: "low",
          createdAt: row.createdAt,
        });
      }
      return opportunities;
    }),

  acceptTeachingSession: protectedProcedure
    .input(z.object({ opportunityId: z.string() }))
    .mutation(async () => {
      if (!isFinancialMasterOverride()) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Paid teaching bookings are disabled while financial features are off.",
        });
      }
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Teaching session booking is unpublished.",
      });
    }),

  getOwnPartnerProfile: protectedProcedure.query(async ({ ctx }) => {
    return (await getLanguagePartner(ctx.user.id)) ?? null;
  }),
});
