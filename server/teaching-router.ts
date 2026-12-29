import { isFinancialMasterOverride } from "@shared/token-features";
import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { getDb, getUserById } from "./db";
import { teacherProfiles } from "../drizzle/schema";
import {
  createTeacherProfile as persistTeacherProfile,
  getTeacherBookings,
  getTeacherProfile,
  getTeacherReviews as listTeacherReviews,
  getTeachers as listTeachers,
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

function financialOff() {
  return !isFinancialMasterOverride();
}

async function mapTeacher(row: typeof teacherProfiles.$inferSelect) {
  const user = await getUserById(row.userId);
  return {
    id: String(row.id),
    userId: row.userId,
    name: user?.displayName || user?.name || user?.username || `Teacher ${row.id}`,
    language: row.language,
    proficiency: row.proficiency,
    rating: Number(row.rating || 0),
    students: row.totalStudents,
    hourlyRate: financialOff() ? 0 : row.hourlyRate,
    storedHourlyRate: row.hourlyRate,
    bio: row.bio || "",
    specialties: asStringArray(row.specialties),
    availability: row.availability || "",
    certifications: asStringArray(row.certifications),
    reviews: row.reviewCount,
    responseTime: row.responseTime || "",
    totalHours: row.totalHoursTaught,
    earnings: 0,
  };
}

export const teachingRouter = router({
  getTeachers: publicProcedure
    .input(
      z.object({
        language: z.string().optional(),
        minRating: z.number().optional(),
        maxRate: z.number().optional(),
        limit: z.number().default(20),
        offset: z.number().default(0),
      })
    )
    .query(async ({ input }) => {
      const rows = await listTeachers({
        language: input.language,
        minRating: input.minRating,
        maxRate: financialOff() ? undefined : input.maxRate,
        limit: input.limit,
        offset: input.offset,
      });
      const teachers = [];
      for (const row of rows) {
        teachers.push(await mapTeacher(row));
      }
      return {
        teachers,
        total: teachers.length,
        limit: input.limit,
        offset: input.offset,
      };
    }),

  getTeacherProfile: publicProcedure
    .input(z.object({ teacherId: z.string() }))
    .query(async ({ input }) => {
      const teacherId = Number(input.teacherId);
      if (!Number.isInteger(teacherId) || teacherId <= 0) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid teacher ID" });
      }
      const db = await getDb();
      if (!db) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database connection failed" });
      }
      const rows = await db.select().from(teacherProfiles).where(eq(teacherProfiles.id, teacherId)).limit(1);
      if (!rows[0]) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Teacher profile is not stored" });
      }
      const reviews = await listTeacherReviews(rows[0].id, 10);
      return {
        ...(await mapTeacher(rows[0])),
        recentReviews: reviews,
        schedule: null,
      };
    }),

  bookSession: protectedProcedure
    .input(
      z.object({
        teacherId: z.string(),
        startTime: z.date(),
        duration: z.number(),
        topic: z.string(),
        notes: z.string().optional(),
      })
    )
    .mutation(async () => {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Paid teaching bookings are disabled while financial features are off.",
      });
    }),

  createTeacherProfile: protectedProcedure
    .input(
      z.object({
        language: z.string(),
        proficiency: z.enum(["Native", "Fluent", "Advanced", "Intermediate"]),
        hourlyRate: z.number().min(5).max(500),
        bio: z.string().max(1000),
        specialties: z.array(z.string()).max(10),
        certifications: z.array(z.string()).optional(),
        availability: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const existing = await getTeacherProfile(ctx.user.id);
      if (existing) {
        throw new TRPCError({ code: "CONFLICT", message: "A teacher profile is already stored for this account" });
      }
      const proficiency = input.proficiency.toLowerCase() as "native" | "fluent" | "advanced" | "intermediate";
      await persistTeacherProfile({
        userId: ctx.user.id,
        language: input.language,
        proficiency,
        hourlyRate: financialOff() ? 0 : Math.round(input.hourlyRate * 100),
        bio: input.bio,
        specialties: input.specialties,
        certifications: input.certifications,
        availability: input.availability,
      });
      return {
        success: true,
        message: "Teacher profile stored. Paid rates stay hidden while financial features are off.",
      };
    }),

  getMyProfile: protectedProcedure.query(async ({ ctx }) => {
    const profile = await getTeacherProfile(ctx.user.id);
    return {
      userId: ctx.user.id,
      isTeacher: Boolean(profile),
      profile: profile ? await mapTeacher(profile) : null,
    };
  }),

  getMyBookings: protectedProcedure
    .input(
      z.object({
        type: z.enum(["student", "teacher"]).optional(),
        status: z.enum(["pending", "confirmed", "completed", "cancelled"]).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const bookings = await getTeacherBookings(ctx.user.id, input.type || "student");
      const filtered = input.status ? bookings.filter((row) => row.status === input.status) : bookings;
      return {
        bookings: filtered,
        total: filtered.length,
      };
    }),

  getEarnings: protectedProcedure
    .input(
      z.object({
        period: z.enum(["week", "month", "year", "all"]).default("month"),
      })
    )
    .query(async () => {
      return {
        totalEarnings: 0,
        thisMonth: 0,
        pending: 0,
        history: [],
      };
    }),

  leaveReview: protectedProcedure
    .input(
      z.object({
        teacherId: z.string(),
        bookingId: z.string(),
        rating: z.number().min(1).max(5),
        comment: z.string().max(500),
      })
    )
    .mutation(async () => {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Teacher reviews stay unpublished until a stored booking exists.",
      });
    }),

  getTeacherReviews: publicProcedure
    .input(
      z.object({
        teacherId: z.string(),
        limit: z.number().default(10),
        offset: z.number().default(0),
      })
    )
    .query(async ({ input }) => {
      const teacherId = Number(input.teacherId);
      if (!Number.isInteger(teacherId) || teacherId <= 0) {
        return { reviews: [], total: 0, averageRating: 0 };
      }
      const reviews = await listTeacherReviews(teacherId, input.limit);
      return {
        reviews,
        total: reviews.length,
        averageRating: 0,
      };
    }),

  searchTeachers: publicProcedure
    .input(
      z.object({
        query: z.string(),
        language: z.string().optional(),
        minRating: z.number().optional(),
        maxRate: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      const rows = await listTeachers({
        language: input.language,
        minRating: input.minRating,
        limit: 20,
      });
      const results = [];
      const q = input.query.trim().toLowerCase();
      for (const row of rows) {
        const mapped = await mapTeacher(row);
        if (!q || mapped.name.toLowerCase().includes(q) || mapped.language.toLowerCase().includes(q) || mapped.bio.toLowerCase().includes(q)) {
          results.push(mapped);
        }
      }
      return {
        results,
        total: results.length,
      };
    }),
});

export default teachingRouter;
