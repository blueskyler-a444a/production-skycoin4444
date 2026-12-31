export const SKY_SCHOOL_INTERNAL_ERROR_MESSAGE =
  "Sky School is temporarily unavailable. Please try again.";

const SAFE_SKY_SCHOOL_ERROR_CODES = new Set([
  "BAD_REQUEST",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "TOO_MANY_REQUESTS",
]);

export function skySchoolPublicErrorMessage(code: string, message: string): string {
  if (code === "INTERNAL_SERVER_ERROR") return SKY_SCHOOL_INTERNAL_ERROR_MESSAGE;
  if (SAFE_SKY_SCHOOL_ERROR_CODES.has(code)) return message;
  return SKY_SCHOOL_INTERNAL_ERROR_MESSAGE;
}
