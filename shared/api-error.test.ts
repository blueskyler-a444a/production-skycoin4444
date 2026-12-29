import { describe, expect, it } from "vitest";
import { apiErrorBody, codeFromHttpStatus, httpStatusForCode } from "./api-error";

describe("shared API error contract", () => {
  it("maps codes to HTTP statuses and back", () => {
    expect(httpStatusForCode("RATE_LIMITED")).toBe(429);
    expect(codeFromHttpStatus(503)).toBe("UNAVAILABLE");
    expect(apiErrorBody("FORBIDDEN", "Admin access is PGP-only.")).toEqual({
      error: "Admin access is PGP-only.",
      code: "FORBIDDEN",
    });
  });
});
