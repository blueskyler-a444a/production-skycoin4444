import { describe, expect, it } from "vitest";
import {
  EXPERIENCE_TARGETS,
  FIRST_60_SECONDS,
  OPERATING_PRINCIPLES,
  QUALITY_BENCHMARKS,
  QUALITY_DIMENSIONS,
  SIGNATURE_PRODUCTS,
  TRANSFORMATION_90_DAYS,
  VISUAL_IDENTITY,
  contrastRatio,
  definitionOfSuccess,
  experienceCheck,
  qualityScorecard,
} from "./quality";

describe("quality layer", () => {
  it("benchmarks are bars, not affiliations", () => {
    expect(QUALITY_BENCHMARKS).toHaveLength(5);
    expect(JSON.stringify(QUALITY_BENCHMARKS).toLowerCase()).not.toContain("partner");
  });
  it("visual identity text pairs pass WCAG AA on navy", () => {
    expect(contrastRatio(VISUAL_IDENTITY.palette.white, VISUAL_IDENTITY.palette.deepNavy)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(VISUAL_IDENTITY.palette.mutedText, VISUAL_IDENTITY.palette.deepNavy)).toBeGreaterThanOrEqual(4.5);
    expect(Object.keys(VISUAL_IDENTITY.moduleAccents)).toHaveLength(5);
  });
  it("experience targets need baselines before claims", () => {
    expect(EXPERIENCE_TARGETS.coreWebVitalsGood.lcpMs).toBe(2500);
    const check = experienceCheck({ lcpMs: 1800 });
    expect(check.find((c) => c.metric === "LCP")!.status).toBe("good");
    expect(check.find((c) => c.metric === "INP")!.status).toBe("baseline not measured");
  });
  it("scorecard: unmeasured is not success; 11 dimensions", () => {
    expect(QUALITY_DIMENSIONS).toHaveLength(11);
    const card = qualityScorecard({ "visual polish": 80, reliability: 70 });
    expect(card.measuredCount).toBe(2);
    expect(card.averageOfMeasured).toBe(75);
    expect(card.dimensions.find((d) => d.dimension === "security")!.status).toBe("unmeasured");
    expect(card.note).toContain("not measured results");
    expect(qualityScorecard({}).averageOfMeasured).toBeNull();
  });
  it("90-day plan, signature products, principles, success definition", () => {
    expect(TRANSFORMATION_90_DAYS).toHaveLength(6);
    expect(SIGNATURE_PRODUCTS.map((p) => p.product).join(" ")).toContain("HOPE");
    expect(OPERATING_PRINCIPLES.join(" ")).toContain("no artificial activity");
    expect(FIRST_60_SECONDS).toHaveLength(4);
    expect(definitionOfSuccess().neverMeasuredBy).toContain("token price");
  });
});
