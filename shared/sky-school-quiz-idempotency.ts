export type SkySchoolQuizAttemptKey = {
  userId: number;
  quizId: string;
  clientRequestId: string;
};

export type SkySchoolQuizAttemptRecord = SkySchoolQuizAttemptKey & {
  trackId: string;
  answers: number[];
  percent: number;
  passed: boolean;
};

export type SkySchoolQuizAttemptAdapter<T extends SkySchoolQuizAttemptKey> = {
  find: (key: SkySchoolQuizAttemptKey) => Promise<T | null>;
  insert: (attempt: T) => Promise<void>;
};

function isUniqueConstraintError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const value = error as { code?: unknown; cause?: { code?: unknown } };
  const code = value.code ?? value.cause?.code;
  return code === "ER_DUP_ENTRY" || code === "SQLITE_CONSTRAINT_UNIQUE";
}

/**
 * Persists one quiz attempt per user/quiz/request ID. The database unique
 * constraint is authoritative; this helper also resolves concurrent retries.
 */
export async function createOrGetQuizAttempt<T extends SkySchoolQuizAttemptKey>(
  adapter: SkySchoolQuizAttemptAdapter<T>,
  attempt: T,
): Promise<{ attempt: T; created: boolean }> {
  const existing = await adapter.find(attempt);
  if (existing) return { attempt: existing, created: false };

  try {
    await adapter.insert(attempt);
    return { attempt, created: true };
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
    const raced = await adapter.find(attempt);
    if (!raced) throw error;
    return { attempt: raced, created: false };
  }
}
