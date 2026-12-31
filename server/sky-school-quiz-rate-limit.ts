export type QuizRateLimitDecision = {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
};

export function createQuizSubmissionLimiter(options: {
  limit: number;
  windowMs: number;
  now?: () => number;
}) {
  const now = options.now ?? Date.now;
  const attempts = new Map<string, number[]>();

  return {
    consume(key: string): QuizRateLimitDecision {
      const currentTime = now();
      const cutoff = currentTime - options.windowMs;
      const recent = (attempts.get(key) ?? []).filter((timestamp) => timestamp > cutoff);
      if (recent.length >= options.limit) {
        attempts.set(key, recent);
        return {
          allowed: false,
          remaining: 0,
          retryAfterMs: Math.max(1, recent[0] + options.windowMs - currentTime),
        };
      }
      recent.push(currentTime);
      attempts.set(key, recent);
      return {
        allowed: true,
        remaining: options.limit - recent.length,
        retryAfterMs: 0,
      };
    },
  };
}

const quizSubmissionLimiter = createQuizSubmissionLimiter({
  limit: 5,
  windowMs: 60_000,
});

export function consumeSkySchoolQuizSubmission(userId: number): QuizRateLimitDecision {
  return quizSubmissionLimiter.consume(String(userId));
}
