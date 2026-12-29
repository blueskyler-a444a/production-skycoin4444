export const API_ERROR_CODES = [
  "BAD_REQUEST",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "UNAVAILABLE",
  "INTERNAL",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export type ApiErrorBody = {
  error: string;
  code: ApiErrorCode;
  requestId?: string;
};

export function apiErrorBody(code: ApiErrorCode, error: string, requestId?: string): ApiErrorBody {
  return requestId ? { error, code, requestId } : { error, code };
}

export function httpStatusForCode(code: ApiErrorCode): number {
  switch (code) {
    case "BAD_REQUEST":
      return 400;
    case "UNAUTHORIZED":
      return 401;
    case "FORBIDDEN":
      return 403;
    case "NOT_FOUND":
      return 404;
    case "CONFLICT":
      return 409;
    case "RATE_LIMITED":
      return 429;
    case "UNAVAILABLE":
      return 503;
    default:
      return 500;
  }
}

export function codeFromHttpStatus(status: number): ApiErrorCode {
  if (status === 400) return "BAD_REQUEST";
  if (status === 401) return "UNAUTHORIZED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "CONFLICT";
  if (status === 429) return "RATE_LIMITED";
  if (status === 503) return "UNAVAILABLE";
  return "INTERNAL";
}

export function codeFromTrpc(code: string): ApiErrorCode {
  if (code === "BAD_REQUEST" || code === "PARSE_ERROR") return "BAD_REQUEST";
  if (code === "UNAUTHORIZED") return "UNAUTHORIZED";
  if (code === "FORBIDDEN") return "FORBIDDEN";
  if (code === "NOT_FOUND") return "NOT_FOUND";
  if (code === "CONFLICT") return "CONFLICT";
  if (code === "TOO_MANY_REQUESTS") return "RATE_LIMITED";
  if (code === "TIMEOUT" || code === "PRECONDITION_FAILED") return "UNAVAILABLE";
  return "INTERNAL";
}
