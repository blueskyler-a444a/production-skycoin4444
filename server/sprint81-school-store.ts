import { and, eq } from "drizzle-orm";
import { getDb } from "./db";
import { pgpIdentities } from "../drizzle/schema";
import { skySchoolLteCertificates, skySchoolLteProgress } from "../drizzle/schema-extended";
import {
  LTE_TRACKS,
  getLteLesson,
  getLteTrack,
  lessonsForLteTrack,
  lteTutorFallback,
  publicLteLesson,
  scoreLteQuiz,
} from "@shared/sprint81-school";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import { utcDayStamp } from "@shared/gaming-fairness";
import { awardSky444tOnce } from "./ecosystem-pillars-store";
import { sha256Hex } from "./sprint81-crypto";

type ProgressRow = {
  userId: number;
  trackId: string;
  lessonId: string;
  hearts: number;
  xp: number;
  streakDays: number;
  lastStudyDay: string | null;
  completed: boolean;
  completedAt: Date | null;
};
type CertRow = {
  userId: number;
  trackId: string;
  badgeTier: string;
  verificationHash: string;
  pgpFingerprint: string | null;
  issuedAt: Date;
};

const memory = {
  progress: [] as ProgressRow[],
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

async function progressFor(userId: number) {
  const dbRows = await withDb(async (db) => db.select().from(skySchoolLteProgress).where(eq(skySchoolLteProgress.userId, userId)), [] as ProgressRow[]);
  return dbRows.length > 0 ? dbRows : memory.progress.filter((row) => row.userId === userId);
}

function nextStreak(lastDay: string | null, today: string, current: number) {
  if (lastDay === today) return Math.max(1, current);
  if (!lastDay) return 1;
  const prev = new Date(`${lastDay}T00:00:00Z`).getTime();
  const now = new Date(`${today}T00:00:00Z`).getTime();
  if (now - prev === 86_400_000) return current + 1;
  return 1;
}

export async function getLteCatalog(userId?: number | null) {
  const rows = userId ? await progressFor(userId) : [];
  const today = utcDayStamp();
  const streak = rows.reduce((max, row) => {
    if (row.lastStudyDay !== today) return max;
    return Math.max(max, row.streakDays);
  }, 0);
  const hearts = rows.length ? Math.min(...rows.map((row) => row.hearts)) : 5;
  return {
    tracks: LTE_TRACKS.map((track) => {
      const lessons = lessonsForLteTrack(track.id);
      const completed = lessons.filter((lesson) => rows.some((row) => row.lessonId === lesson.id && row.completed)).length;
      const nextLesson = lessons.find((lesson) => !rows.some((row) => row.lessonId === lesson.id && row.completed)) ?? null;
      return {
        ...track,
        lessonCount: lessons.length,
        completedLessons: completed,
        progress: lessons.length ? Math.round((completed / lessons.length) * 100) : 0,
        certified: false,
        nextLessonId: nextLesson?.id ?? null,
        nextLessonTitle: nextLesson?.title ?? null,
      };
    }),
    hearts,
    streak,
    xp: rows.reduce((sum, row) => sum + row.xp, 0),
    token: SKY444T_TOKEN,
    disclaimer: SKY444T_TOKEN.disclaimer,
  };
}

export async function getLteTrackView(trackId: string, userId?: number | null) {
  const track = getLteTrack(trackId);
  if (!track) return null;
  const rows = userId ? await progressFor(userId) : [];
  const lessons = lessonsForLteTrack(trackId).map((lesson) => ({
    ...publicLteLesson(lesson),
    completed: rows.some((row) => row.lessonId === lesson.id && row.completed),
  }));
  return { ...track, lessons };
}

export async function getLteLessonView(lessonId: string, userId?: number | null) {
  const lesson = getLteLesson(lessonId);
  if (!lesson) return null;
  const rows = userId ? await progressFor(userId) : [];
  const trackLessons = lessonsForLteTrack(lesson.trackId);
  const index = trackLessons.findIndex((item) => item.id === lesson.id);
  const row = rows.find((item) => item.lessonId === lessonId);
  return {
    ...publicLteLesson(lesson),
    completed: Boolean(row?.completed),
    hearts: row?.hearts ?? 5,
    previousLessonId: index > 0 ? trackLessons[index - 1]!.id : null,
    nextLessonId: index >= 0 && index < trackLessons.length - 1 ? trackLessons[index + 1]!.id : null,
    track: getLteTrack(lesson.trackId),
  };
}

async function upsertProgress(row: ProgressRow) {
  const existing = memory.progress.find((item) => item.userId === row.userId && item.lessonId === row.lessonId);
  if (existing) Object.assign(existing, row);
  else memory.progress.push(row);
  await withDb(async (db) => {
    await db.insert(skySchoolLteProgress).values(row).onDuplicateKeyUpdate({
      set: {
        hearts: row.hearts,
        xp: row.xp,
        streakDays: row.streakDays,
        lastStudyDay: row.lastStudyDay,
        completed: row.completed,
        completedAt: row.completedAt,
      },
    });
    return true;
  }, true);
}

async function fingerprintFor(userId: number) {
  return withDb(async (db) => {
    const [row] = await db.select().from(pgpIdentities).where(eq(pgpIdentities.userId, userId)).limit(1);
    return row && !row.revokedAt ? row.fingerprint : null;
  }, null as string | null);
}

async function maybeIssueCertificate(userId: number, trackId: string) {
  const lessons = lessonsForLteTrack(trackId);
  const rows = await progressFor(userId);
  const done = lessons.every((lesson) => rows.some((row) => row.lessonId === lesson.id && row.completed));
  if (!done) return null;
  const existing = memory.certs.find((cert) => cert.userId === userId && cert.trackId === trackId)
    ?? await withDb(async (db) => {
      const [row] = await db.select().from(skySchoolLteCertificates).where(and(eq(skySchoolLteCertificates.userId, userId), eq(skySchoolLteCertificates.trackId, trackId))).limit(1);
      return row ?? null;
    }, null as CertRow | null);
  if (existing) return existing;
  const issuedAt = new Date();
  const badgeTier = rows.reduce((sum, row) => sum + row.xp, 0) >= 80 ? "gold" : "silver";
  const verificationHash = sha256Hex(`${userId}:${trackId}:${issuedAt.toISOString()}:${badgeTier}:sky-school-lte`);
  const cert: CertRow = {
    userId,
    trackId,
    badgeTier,
    verificationHash,
    pgpFingerprint: await fingerprintFor(userId),
    issuedAt,
  };
  memory.certs.push(cert);
  await withDb(async (db) => {
    await db.insert(skySchoolLteCertificates).values(cert);
    return true;
  }, true);
  return cert;
}

export async function submitLteLesson(input: { userId: number; lessonId: string; answers: number[] }) {
  const lesson = getLteLesson(input.lessonId);
  if (!lesson) return { success: false as const, message: "Unknown lesson." };
  if (input.answers.length !== lesson.quiz.length) return { success: false as const, message: "Answer every quiz item." };
  const scored = scoreLteQuiz(lesson, input.answers);
  const today = utcDayStamp();
  const rows = await progressFor(input.userId);
  const previous = rows.find((row) => row.lessonId === lesson.id);
  if (previous?.completed) {
    const cert = await maybeIssueCertificate(input.userId, lesson.trackId);
    return {
      success: true as const,
      alreadyCompleted: true,
      passed: true,
      xpAwarded: 0,
      sky444t: 0,
      hearts: previous.hearts,
      streak: previous.streakDays,
      certificate: cert,
    };
  }
  const hearts = Math.max(0, (previous?.hearts ?? 5) - (scored.passed ? 0 : 1));
  const streak = nextStreak(previous?.lastStudyDay ?? rows[0]?.lastStudyDay ?? null, today, previous?.streakDays ?? rows[0]?.streakDays ?? 0);
  const xp = (previous?.xp ?? 0) + (scored.passed ? 20 + streak * 2 : 4);
  const row: ProgressRow = {
    userId: input.userId,
    trackId: lesson.trackId,
    lessonId: lesson.id,
    hearts: scored.passed ? Math.min(5, hearts + 1) : hearts,
    xp,
    streakDays: streak,
    lastStudyDay: today,
    completed: scored.passed,
    completedAt: scored.passed ? new Date() : null,
  };
  await upsertProgress(row);
  let sky444t = 0;
  let certificate = null;
  if (scored.passed) {
    const track = getLteTrack(lesson.trackId);
    const lessons = lessonsForLteTrack(lesson.trackId);
    const latest = await progressFor(input.userId);
    if (track && lessons.every((item) => latest.some((progress) => progress.lessonId === item.id && progress.completed))) {
      const award = await awardSky444tOnce(input.userId, "studyTrackComplete", `lte:${lesson.trackId}`);
      sky444t = award.amount;
      certificate = await maybeIssueCertificate(input.userId, lesson.trackId);
    } else {
      const award = await awardSky444tOnce(input.userId, "studyLesson", `lte:${lesson.id}`);
      sky444t = award.amount;
      try {
        const { awardEarnSource } = await import("./token-ledger");
        await awardEarnSource(input.userId, "lesson", lesson.id);
      } catch {
        // Lesson progress stays saved if earn-source tables lag.
      }
    }
  }
  return {
    success: true as const,
    alreadyCompleted: false,
    passed: scored.passed,
    percent: scored.percent,
    xpAwarded: scored.passed ? 20 : 4,
    sky444t,
    hearts: row.hearts,
    streak,
    certificate,
    disclaimer: SKY444T_TOKEN.disclaimer,
  };
}

export async function tutorLteLesson(lessonId: string, message: string) {
  const lesson = getLteLesson(lessonId);
  if (!lesson) return { reply: "That lesson is not published.", fallback: true };
  const prompt = message.trim().slice(0, 1000);
  if (!prompt) return { reply: "Ask a question about this lesson.", fallback: true };
  try {
    const { invokeLLM } = await import("./_core/llm");
    const resp = await invokeLLM({
      messages: [
        {
          role: "system",
          content: [
            "You are HOPE AI Language Tutor for Sky School.",
            "Teach only from the active lesson. Keep replies under 120 words.",
            "Never ask for private keys, seed phrases, passwords, or payment.",
            `Lesson title: ${lesson.title}`,
            `Summary: ${lesson.summary}`,
            `Key points: ${lesson.keyPoints.join(" | ")}`,
          ].join("\n"),
        },
        { role: "user", content: prompt },
      ],
    });
    const reply = String(resp.choices?.[0]?.message?.content || "").trim();
    if (!reply) {
      const { recordLlmFallback } = await import("./_core/llm-stats");
      recordLlmFallback();
      return { reply: lteTutorFallback(lesson, prompt), fallback: true };
    }
    return { reply, fallback: false };
  } catch {
    const { recordLlmFallback } = await import("./_core/llm-stats");
    recordLlmFallback();
    return { reply: lteTutorFallback(lesson, prompt), fallback: true };
  }
}

export async function getLteCertificate(hash: string) {
  const mem = memory.certs.find((cert) => cert.verificationHash === hash);
  const dbCert = await withDb(async (db) => {
    const [row] = await db.select().from(skySchoolLteCertificates).where(eq(skySchoolLteCertificates.verificationHash, hash)).limit(1);
    return row ?? null;
  }, null as CertRow | null);
  const cert = dbCert ?? mem ?? null;
  if (!cert) return null;
  return { ...cert, track: getLteTrack(cert.trackId), valid: true };
}

export async function listMyCertificates(userId: number) {
  const dbRows = await withDb(async (db) => db.select().from(skySchoolLteCertificates).where(eq(skySchoolLteCertificates.userId, userId)), [] as CertRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.certs.filter((cert) => cert.userId === userId);
  return rows.map((cert) => ({ ...cert, track: getLteTrack(cert.trackId) }));
}

export function resetLteMemoryForTests() {
  memory.progress = [];
  memory.certs = [];
}
