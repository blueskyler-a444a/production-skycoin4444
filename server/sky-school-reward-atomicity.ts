import { createHash } from "node:crypto";

export type SkySchoolRewardTransaction = {
  reserve: () => Promise<void>;
  credit: () => Promise<void>;
};

export type SkySchoolRewardTransactionAdapter = {
  transaction: (work: (tx: SkySchoolRewardTransaction) => Promise<void>) => Promise<void>;
};

export function skySchoolRewardIdempotencyKey(reason: string, ref: string) {
  const digest = createHash("sha256").update(`sky-school-reward:v1:${reason}:${ref}`).digest("hex");
  return `academy:${digest}`;
}

export function isDuplicateRewardIdempotencyError(error: unknown) {
  if (!error || typeof error !== "object" || !("code" in error)) return false;
  const code = String((error as { code?: unknown }).code ?? "");
  return code === "ER_DUP_ENTRY" || code === "SQLITE_CONSTRAINT_UNIQUE" || code === "SQLITE_CONSTRAINT_PRIMARYKEY";
}

export async function commitSkySchoolRewardOnce(
  adapter: SkySchoolRewardTransactionAdapter,
): Promise<{ awarded: boolean; alreadyAwarded: boolean }> {
  try {
    await adapter.transaction(async (tx) => {
      await tx.reserve();
      await tx.credit();
    });
    return { awarded: true, alreadyAwarded: false };
  } catch (error) {
    if (isDuplicateRewardIdempotencyError(error)) {
      return { awarded: false, alreadyAwarded: true };
    }
    throw error;
  }
}
