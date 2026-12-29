import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "./db";
import {
  SKY_SCHOOL_BADGES,
  SKY_SCHOOL_LESSONS,
  SKY_SCHOOL_MILESTONES,
  SKY_SCHOOL_QUIZZES,
  SKY_SCHOOL_TRACKS,
  getSkySchoolLesson,
  getSkySchoolQuiz,
  getSkySchoolTrack,
  lessonsForTrack,
  publicQuiz,
  quizForTrack,
  scoreQuiz,
  studyTutorFallback,
} from "@shared/sky-school-catalog";
import { SKY444T_REWARDS, SKY444T_TOKEN, isFinancialSandboxEnabled } from "@shared/sky444t-treasury";
import { awardSky444tOnce } from "./ecosystem-pillars-store";
import {
  skySchoolAcademyCertificates,
  skySchoolAcademyLessons,
  skySchoolAcademyQuizzes,
  skySchoolAcademyTracks,
  skySchoolLessonProgress,
  skySchoolMasteryBadges,
  skySchoolQuizAttempts,
  skySchoolRewardClaims,
} from "../drizzle/schema-extended";
import { users } from "../drizzle/schema";

type ProgressRow = { userId: number; lessonId: string; trackId: string };
type AttemptRow = { userId: number; quizId: string; trackId: string; answers: number[]; percent: number; passed: boolean };
type BadgeRow = { userId: number; badgeId: string; trackId: string };
type ClaimRow = { userId: number; milestoneId: string; reason: string; amount: number };
type CertRow = { userId: number; trackId: string; displayName: string; verificationHash: string; issuedAt: Date };

const memory = {
  seeded: false,
  progress: [] as ProgressRow[],
  attempts: [] as AttemptRow[],
  badges: [] as BadgeRow[],
  claims: [] as ClaimRow[],
  certs: [] as CertRow[],
};

async function withDb<T>(fn: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>, fallback: T): Promise<T> {
  try {
    const db = await getDb();
    if (!db) return fallback;
    return await fn(db);
  } catch {
    return fallback;
  }
}

export async function seedSkySchoolAcademy(): Promise<{ seeded: number; source: "database" | "memory" }> {
  memory.seeded = true;
  return withDb(async (db) => {
    for (const track of SKY_SCHOOL_TRACKS) {
      await db.insert(skySchoolAcademyTracks).values({
        slug: track.id,
        title: track.title,
        summary: track.summary,
        accent: track.accent,
        glyph: track.glyph,
        courseId: track.courseId,
        badgeId: track.badgeId,
      }).onDuplicateKeyUpdate({
        set: {
          title: track.title,
          summary: track.summary,
          accent: track.accent,
          glyph: track.glyph,
          courseId: track.courseId,
          badgeId: track.badgeId,
        },
      });
    }
    for (const lesson of SKY_SCHOOL_LESSONS) {
      await db.insert(skySchoolAcademyLessons).values({
        slug: lesson.id,
        trackId: lesson.trackId,
        courseId: lesson.courseId,
        title: lesson.title,
        summary: lesson.summary,
        minutes: lesson.minutes,
        orderIndex: lesson.order,
        body: lesson.body,
        keyPoints: lesson.keyPoints,
        practice: lesson.practice,
      }).onDuplicateKeyUpdate({
        set: {
          trackId: lesson.trackId,
          courseId: lesson.courseId,
          title: lesson.title,
          summary: lesson.summary,
          minutes: lesson.minutes,
          orderIndex: lesson.order,
          body: lesson.body,
          keyPoints: lesson.keyPoints,
          practice: lesson.practice,
        },
      });
    }
    for (const quiz of SKY_SCHOOL_QUIZZES) {
      await db.insert(skySchoolAcademyQuizzes).values({
        slug: quiz.id,
        trackId: quiz.trackId,
        courseId: quiz.courseId,
        title: quiz.title,
        passPercent: quiz.passPercent,
        questions: quiz.questions,
      }).onDuplicateKeyUpdate({
        set: {
          trackId: quiz.trackId,
          courseId: quiz.courseId,
          title: quiz.title,
          passPercent: quiz.passPercent,
          questions: quiz.questions,
        },
      });
    }
    return { seeded: SKY_SCHOOL_TRACKS.length, source: "database" as "database" | "memory" };
  }, { seeded: SKY_SCHOOL_TRACKS.length, source: "memory" as "database" | "memory" });
}

async function completedLessonIds(userId: number | null) {
  if (!userId) return [] as string[];
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(skySchoolLessonProgress).where(eq(skySchoolLessonProgress.userId, userId));
    return rows.map((row) => row.lessonId);
  }, null as string[] | null);
  if (dbRows) return dbRows;
  return memory.progress.filter((row) => row.userId === userId).map((row) => row.lessonId);
}

async function earnedBadges(userId: number | null) {
  if (!userId) return [] as BadgeRow[];
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(skySchoolMasteryBadges).where(eq(skySchoolMasteryBadges.userId, userId));
    return rows.map((row) => ({ userId: row.userId, badgeId: row.badgeId, trackId: row.trackId }));
  }, null as BadgeRow[] | null);
  if (dbRows) return dbRows;
  return memory.badges.filter((row) => row.userId === userId);
}

async function claimedMilestones(userId: number | null) {
  if (!userId) return [] as ClaimRow[];
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(skySchoolRewardClaims).where(eq(skySchoolRewardClaims.userId, userId));
    return rows.map((row) => ({ userId: row.userId, milestoneId: row.milestoneId, reason: row.reason, amount: row.amount }));
  }, null as ClaimRow[] | null);
  if (dbRows) return dbRows;
  return memory.claims.filter((row) => row.userId === userId);
}

async function recordClaim(userId: number, milestoneId: string, reason: string, amount: number) {
  const existing = (await claimedMilestones(userId)).some((row) => row.milestoneId === milestoneId);
  if (existing) return false;
  memory.claims.push({ userId, milestoneId, reason, amount });
  await withDb(async (db) => {
    await db.insert(skySchoolRewardClaims).values({ userId, milestoneId, reason, amount }).onDuplicateKeyUpdate({
      set: { amount },
    });
    return true;
  }, false);
  return true;
}

async function grantMilestone(userId: number, milestoneId: string, reason: keyof typeof SKY444T_REWARDS) {
  const claimed = await recordClaim(userId, milestoneId, reason, SKY444T_REWARDS[reason]);
  if (!claimed) return { awarded: 0, alreadyClaimed: true, gated: false };
  if (!isFinancialSandboxEnabled()) {
    return { awarded: 0, alreadyClaimed: false, gated: true };
  }
  const award = await awardSky444tOnce(userId, reason, milestoneId);
  return { awarded: award.success ? award.amount : 0, alreadyClaimed: false, gated: false };
}

async function displayNameFor(userId: number) {
  const dbName = await withDb(async (db) => {
    const [row] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    return row?.displayName || row?.username || row?.name || `Learner ${userId}`;
  }, null as string | null);
  return dbName || `Learner ${userId}`;
}

function certificateHash(userId: number, trackId: string, issuedAt: Date) {
  return createHash("sha256").update(`sky-school:${userId}:${trackId}:${issuedAt.toISOString()}`).digest("hex").slice(0, 40);
}

async function listCertificates(userId: number) {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(skySchoolAcademyCertificates).where(eq(skySchoolAcademyCertificates.userId, userId));
    return rows.map((row) => ({
      userId: row.userId,
      trackId: row.trackId,
      displayName: row.displayName,
      verificationHash: row.verificationHash,
      issuedAt: row.issuedAt,
    }));
  }, null as CertRow[] | null);
  if (dbRows) return dbRows;
  return memory.certs.filter((row) => row.userId === userId);
}

async function issueCertificate(userId: number, trackId: string) {
  const existing = (await listCertificates(userId)).find((row) => row.trackId === trackId);
  if (existing) return existing;
  const issuedAt = new Date();
  const cert: CertRow = {
    userId,
    trackId,
    displayName: await displayNameFor(userId),
    verificationHash: certificateHash(userId, trackId, issuedAt),
    issuedAt,
  };
  memory.certs.push(cert);
  await withDb(async (db) => {
    await db.insert(skySchoolAcademyCertificates).values(cert).onDuplicateKeyUpdate({
      set: { displayName: cert.displayName },
    });
    return true;
  }, false);
  return cert;
}

export async function getAcademyCatalog(userId?: number | null) {
  await seedSkySchoolAcademy();
  const completed = await completedLessonIds(userId ?? null);
  const badges = await earnedBadges(userId ?? null);
  const claims = await claimedMilestones(userId ?? null);
  const tracks = SKY_SCHOOL_TRACKS.map((track) => {
    const lessons = lessonsForTrack(track.id);
    const done = lessons.filter((lesson) => completed.includes(lesson.id)).length;
    const quiz = quizForTrack(track.id);
    return {
      ...track,
      lessonCount: lessons.length,
      completedLessons: done,
      progress: lessons.length ? Math.round((done / lessons.length) * 100) : 0,
      quizId: quiz?.id ?? null,
      mastered: badges.some((badge) => badge.badgeId === track.badgeId),
      lessons: lessons.map((lesson) => ({
        id: lesson.id,
        title: lesson.title,
        summary: lesson.summary,
        minutes: lesson.minutes,
        order: lesson.order,
        completed: completed.includes(lesson.id),
      })),
    };
  });
  return {
    tracks,
    badges: SKY_SCHOOL_BADGES.map((badge) => ({ ...badge, earned: badges.some((row) => row.badgeId === badge.id) })),
    milestones: SKY_SCHOOL_MILESTONES.map((milestone) => ({
      ...milestone,
      amount: SKY444T_REWARDS[milestone.rewardReason],
      claimed: claims.some((claim) => claim.milestoneId === milestone.id || claim.milestoneId.startsWith(`${milestone.id}:`)),
    })),
    token: SKY444T_TOKEN,
    disclaimer: SKY444T_TOKEN.disclaimer,
    rewardsEnabled: isFinancialSandboxEnabled(),
    certificates: userId ? await listCertificates(userId) : [],
    hud: await schoolHud(userId ?? null),
  };
}

async function schoolHud(userId: number | null) {
  try {
    const engagement = await import("./engagement-store");
    const hud = await engagement.getEngagementHud(userId);
    return {
      streak: hud.streak,
      bestStreak: hud.bestStreak,
      xp: hud.xp,
      quizStreak: hud.quizStreak,
      rank: hud.rank,
    };
  } catch {
    return { streak: 0, bestStreak: 0, xp: 0, quizStreak: 0, rank: null };
  }
}

export async function getAcademyTrack(trackId: string, userId?: number | null) {
  const catalog = await getAcademyCatalog(userId);
  return catalog.tracks.find((track) => track.id === trackId) ?? null;
}

export async function getAcademyLesson(lessonId: string, userId?: number | null) {
  await seedSkySchoolAcademy();
  const lesson = getSkySchoolLesson(lessonId);
  if (!lesson) return null;
  const completed = await completedLessonIds(userId ?? null);
  const trackLessons = lessonsForTrack(lesson.trackId);
  const index = trackLessons.findIndex((item) => item.id === lesson.id);
  return {
    ...lesson,
    completed: completed.includes(lesson.id),
    previousLessonId: index > 0 ? trackLessons[index - 1].id : null,
    nextLessonId: index >= 0 && index < trackLessons.length - 1 ? trackLessons[index + 1].id : null,
    quizId: quizForTrack(lesson.trackId)?.id ?? null,
    track: getSkySchoolTrack(lesson.trackId),
  };
}

export async function completeAcademyLesson(userId: number, lessonId: string) {
  const lesson = getSkySchoolLesson(lessonId);
  if (!lesson) return { success: false as const, message: "Unknown lesson." };
  const already = (await completedLessonIds(userId)).includes(lessonId);
  if (!already) {
    memory.progress.push({ userId, lessonId, trackId: lesson.trackId });
    await withDb(async (db) => {
      await db.insert(skySchoolLessonProgress).values({
        userId,
        lessonId,
        trackId: lesson.trackId,
      }).onDuplicateKeyUpdate({ set: { trackId: lesson.trackId } });
      return true;
    }, false);
  }
  const rewards: Array<{ milestoneId: string; amount: number }> = [];
  const first = await grantMilestone(userId, "first-lesson", "studyLesson");
  if (first.awarded) rewards.push({ milestoneId: "first-lesson", amount: first.awarded });
  const trackState = await maybeCompleteTrack(userId, lesson.trackId);
  rewards.push(...trackState.rewards);
  if (!already) {
    try {
      const engagement = await import("./engagement-store");
      await engagement.safeRecordEngagement(userId, "schoolLesson");
    } catch {
      // Keep lesson completion available if engagement tables are not migrated yet.
    }
    try {
      const sprint82 = await import("./sprint82-store");
      await sprint82.noteSquadActivity(userId, "lesson", `lesson:${userId}:${lessonId}`, 1);
      await sprint82.recordImpactReceipt({
        batchId: `lesson:${userId}:${lessonId}`.slice(0, 48),
        categoryHint: "education",
        source: "lesson",
        amountSky444t: 0,
        impactPoints: 4,
      });
    } catch {
      // Squad turf tables may lag a migration.
    }
    try {
      const circle = await import("./charity-full-circle-store");
      await circle.noteSchoolLesson(userId, lessonId);
    } catch {
      // Impact Points stay best-effort after lesson completion.
    }
  }
  return {
    success: true as const,
    alreadyCompleted: already,
    progress: await getAcademyCatalog(userId),
    rewards,
    token: SKY444T_TOKEN.symbol,
    disclaimer: SKY444T_TOKEN.disclaimer,
    xpAwarded: already ? 0 : 20,
    nextLessonId: (await getAcademyLesson(lessonId, userId))?.nextLessonId ?? null,
  };
}

export async function getAcademyQuiz(quizId: string) {
  await seedSkySchoolAcademy();
  const quiz = getSkySchoolQuiz(quizId);
  if (!quiz) return null;
  return publicQuiz(quiz);
}

async function awardBadge(userId: number, badgeId: string, trackId: string) {
  const badges = await earnedBadges(userId);
  if (badges.some((badge) => badge.badgeId === badgeId)) return false;
  memory.badges.push({ userId, badgeId, trackId });
  await withDb(async (db) => {
    await db.insert(skySchoolMasteryBadges).values({ userId, badgeId, trackId }).onDuplicateKeyUpdate({
      set: { trackId },
    });
    return true;
  }, false);
  return true;
}

async function maybeCompleteTrack(userId: number, trackId: string) {
  const rewards: Array<{ milestoneId: string; amount: number }> = [];
  const track = getSkySchoolTrack(trackId);
  if (!track) return { rewards, trackComplete: false };
  const completed = await completedLessonIds(userId);
  const lessons = lessonsForTrack(trackId);
  const badges = await earnedBadges(userId);
  const lessonsDone = lessons.every((lesson) => completed.includes(lesson.id));
  const mastered = badges.some((badge) => badge.badgeId === track.badgeId);
  if (lessonsDone && mastered) {
    const grant = await grantMilestone(userId, `track-complete:${trackId}`, "studyTrackComplete");
    if (grant.awarded) rewards.push({ milestoneId: `track-complete:${trackId}`, amount: grant.awarded });
    await issueCertificate(userId, trackId);
  }
  if (SKY_SCHOOL_BADGES.every((badge) => badges.some((row) => row.badgeId === badge.id) || (mastered && badge.id === track.badgeId))) {
    const latest = await earnedBadges(userId);
    if (SKY_SCHOOL_BADGES.every((badge) => latest.some((row) => row.badgeId === badge.id))) {
      const academy = await grantMilestone(userId, "academy-complete", "studyAcademyComplete");
      if (academy.awarded) rewards.push({ milestoneId: "academy-complete", amount: academy.awarded });
    }
  }
  return { rewards, trackComplete: lessonsDone && mastered };
}

export async function submitAcademyQuiz(userId: number, quizId: string, answers: number[]) {
  const quiz = getSkySchoolQuiz(quizId);
  if (!quiz) return { success: false as const, message: "Unknown quiz." };
  if (answers.length !== quiz.questions.length) {
    return { success: false as const, message: "Submit one answer for every question." };
  }
  const scored = scoreQuiz(quiz, answers);
  memory.attempts.push({
    userId,
    quizId,
    trackId: quiz.trackId,
    answers,
    percent: scored.percent,
    passed: scored.passed,
  });
  await withDb(async (db) => {
    await db.insert(skySchoolQuizAttempts).values({
      userId,
      quizId,
      trackId: quiz.trackId,
      answers,
      percent: scored.percent,
      passed: scored.passed,
    });
    return true;
  }, false);

  const rewards: Array<{ milestoneId: string; amount: number }> = [];
  let badgeAwarded = false;
  if (scored.passed) {
    const track = getSkySchoolTrack(quiz.trackId);
    if (track) badgeAwarded = await awardBadge(userId, track.badgeId, track.id);
    const mastery = await grantMilestone(userId, "first-mastery", "studyQuizMastery");
    if (mastery.awarded) rewards.push({ milestoneId: "first-mastery", amount: mastery.awarded });
    const trackState = await maybeCompleteTrack(userId, quiz.trackId);
    rewards.push(...trackState.rewards);
  }

  try {
    const engagement = await import("./engagement-store");
    await engagement.safeRecordEngagement(userId, "schoolQuiz", { quizPassed: scored.passed });
  } catch {
    // Keep quiz grading available if engagement tables are not migrated yet.
  }

  return {
    success: true as const,
    ...scored,
    badgeAwarded,
    badge: scored.passed ? SKY_SCHOOL_BADGES.find((badge) => badge.trackId === quiz.trackId) ?? null : null,
    rewards,
    token: SKY444T_TOKEN.symbol,
    disclaimer: SKY444T_TOKEN.disclaimer,
    xpAwarded: 30,
    rewardsEnabled: isFinancialSandboxEnabled(),
    certificate: scored.passed ? (await listCertificates(userId)).find((row) => row.trackId === quiz.trackId) ?? null : null,
  };
}

export async function getAcademyCertificate(hash: string) {
  const mem = memory.certs.find((cert) => cert.verificationHash === hash);
  const dbCert = await withDb(async (db) => {
    const [row] = await db.select().from(skySchoolAcademyCertificates).where(eq(skySchoolAcademyCertificates.verificationHash, hash)).limit(1);
    return row
      ? {
          userId: row.userId,
          trackId: row.trackId,
          displayName: row.displayName,
          verificationHash: row.verificationHash,
          issuedAt: row.issuedAt,
        }
      : null;
  }, null as CertRow | null);
  const cert = dbCert ?? mem ?? null;
  if (!cert) return null;
  return {
    ...cert,
    track: getSkySchoolTrack(cert.trackId),
    valid: true,
    verifyPath: `/sky-school/certificate/${cert.verificationHash}`,
    disclaimer: SKY444T_TOKEN.disclaimer,
  };
}

export async function listAcademyCertificates(userId: number) {
  const rows = await listCertificates(userId);
  return rows.map((cert) => ({
    ...cert,
    track: getSkySchoolTrack(cert.trackId),
    verifyPath: `/sky-school/certificate/${cert.verificationHash}`,
  }));
}

export async function tutorAcademyLesson(lessonId: string, message: string) {
  const lesson = getSkySchoolLesson(lessonId);
  if (!lesson) return { reply: "Unknown lesson.", fallback: true };
  const prompt = message.trim().slice(0, 1000);
  if (!prompt) return { reply: "Ask a question about this lesson.", fallback: true };
  try {
    const { invokeLLM } = await import("./_core/llm");
    const resp = await invokeLLM({
      messages: [
        {
          role: "system",
          content: [
            "You are HOPE AI Study Tutor for Sky School.",
            "Teach only from the active lesson. Keep replies under 120 words.",
            "Never ask for private keys, seed phrases, passwords, or payment.",
            "Never promise cash, mainnet value, or real-money wagering.",
            `Lesson title: ${lesson.title}`,
            `Summary: ${lesson.summary}`,
            `Body: ${lesson.body.join(" ")}`,
            `Key points: ${lesson.keyPoints.join(" | ")}`,
            `Practice: ${lesson.practice}`,
          ].join("\n"),
        },
        { role: "user", content: prompt },
      ],
    });
    const reply = String(resp.choices?.[0]?.message?.content || "").trim();
    if (!reply) {
      const { recordLlmFallback } = await import("./_core/llm-stats");
      recordLlmFallback();
      return { reply: studyTutorFallback(lesson, prompt), fallback: true };
    }
    return { reply, fallback: false };
  } catch {
    const { recordLlmFallback } = await import("./_core/llm-stats");
    recordLlmFallback();
    return { reply: studyTutorFallback(lesson, prompt), fallback: true };
  }
}

export async function getAcademyProgress(userId: number) {
  return getAcademyCatalog(userId);
}
