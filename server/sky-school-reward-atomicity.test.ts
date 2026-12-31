import { describe, expect, it } from "vitest";
import {
  commitSkySchoolRewardOnce,
  isDuplicateRewardIdempotencyError,
  skySchoolRewardIdempotencyKey,
  type SkySchoolRewardTransaction,
} from "./sky-school-reward-atomicity";

describe("Sky School reward idempotency", () => {
  it("creates stable, bounded keys scoped to the reward reason and reference", () => {
    const key = skySchoolRewardIdempotencyKey("studyQuizMastery", "first-mastery");
    expect(key).toMatch(/^academy:[a-f0-9]{64}$/);
    expect(key).toBe(skySchoolRewardIdempotencyKey("studyQuizMastery", "first-mastery"));
    expect(key).not.toBe(skySchoolRewardIdempotencyKey("studyLesson", "first-mastery"));
  });

  it("credits once when concurrent callers contend for the same unique reservation", async () => {
    const reservations = new Set<string>();
    let credits = 0;
    const reserveAndCredit = async (): Promise<SkySchoolRewardTransaction> => ({
      reserve: async () => {
        if (reservations.has("user:7:academy:key")) {
          throw Object.assign(new Error("duplicate"), { code: "ER_DUP_ENTRY" });
        }
        reservations.add("user:7:academy:key");
      },
      credit: async () => { credits += 1; },
    });
    const adapter = {
      transaction: async (work: (tx: SkySchoolRewardTransaction) => Promise<void>) => work(await reserveAndCredit()),
    };

    const results = await Promise.all([
      commitSkySchoolRewardOnce(adapter),
      commitSkySchoolRewardOnce(adapter),
    ]);
    expect(credits).toBe(1);
    expect(results.filter((result) => result.awarded)).toHaveLength(1);
    expect(results.filter((result) => result.alreadyAwarded)).toHaveLength(1);
  });

  it("does not classify unrelated database failures as duplicates", () => {
    expect(isDuplicateRewardIdempotencyError({ code: "ER_DUP_ENTRY" })).toBe(true);
    expect(isDuplicateRewardIdempotencyError({ code: "ECONNRESET" })).toBe(false);
    expect(isDuplicateRewardIdempotencyError(new Error("failed"))).toBe(false);
  });

  it("propagates non-duplicate failures so the transaction can roll back", async () => {
    await expect(commitSkySchoolRewardOnce({
      transaction: async (work) => work({
        reserve: async () => undefined,
        credit: async () => { throw new Error("ledger write failed"); },
      }),
    })).rejects.toThrow("ledger write failed");
  });
});
