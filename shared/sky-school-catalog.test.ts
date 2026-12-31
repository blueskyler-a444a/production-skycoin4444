import { describe, expect, it } from "vitest";
import { validateSkySchoolCatalog } from "./sky-school-catalog";

describe("Sky School catalog integrity", () => {
  it("has unique identifiers and valid cross-references", () => {
    expect(validateSkySchoolCatalog()).toEqual([]);
  });
});
