import { describe, expect, it } from "vitest";
import {
  SKY_SCHOOL_INTERNAL_ERROR_MESSAGE,
  skySchoolPublicErrorMessage,
} from "./sky-school-error";

describe("Sky School public error messages", () => {
  it("replaces internal exception text with a stable message", () => {
    const leaked = "mysql://user:password@db.internal secret=provider-key";
    expect(skySchoolPublicErrorMessage("INTERNAL_SERVER_ERROR", leaked)).toBe(
      SKY_SCHOOL_INTERNAL_ERROR_MESSAGE,
    );
    expect(skySchoolPublicErrorMessage("INTERNAL_SERVER_ERROR", leaked)).not.toContain("password");
    expect(skySchoolPublicErrorMessage("INTERNAL_SERVER_ERROR", leaked)).not.toContain("provider-key");
  });

  it("preserves safe, actionable tRPC errors", () => {
    expect(skySchoolPublicErrorMessage("BAD_REQUEST", "Invalid quiz answer.")).toBe(
      "Invalid quiz answer.",
    );
    expect(skySchoolPublicErrorMessage("UNAUTHORIZED", "Please sign in.")).toBe("Please sign in.");
    expect(skySchoolPublicErrorMessage("NOT_FOUND", "Unknown lesson.")).toBe("Unknown lesson.");
  });

  it("fails closed for unrecognized error codes", () => {
    expect(skySchoolPublicErrorMessage("CUSTOM_DATABASE_FAILURE", "raw SQL detail")).toBe(
      SKY_SCHOOL_INTERNAL_ERROR_MESSAGE,
    );
  });
});
