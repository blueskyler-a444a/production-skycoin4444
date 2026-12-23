const FINGERPRINT_PATTERN = /^[A-F0-9]{40,64}$/;
const CHALLENGE_ID_PATTERN = /^[0-9a-f-]{36}$/i;

export function normalizePgpFingerprint(value: unknown): string {
  return String(value ?? "").replace(/\s/g, "").toUpperCase();
}

export function isValidPgpFingerprint(value: unknown): boolean {
  return FINGERPRINT_PATTERN.test(normalizePgpFingerprint(value));
}

export function isValidPgpChallengeId(value: unknown): boolean {
  return CHALLENGE_ID_PATTERN.test(String(value ?? ""));
}

export function isValidPgpSignatureArmor(value: unknown): boolean {
  const signature = String(value ?? "");
  return signature.length >= 100 && signature.length <= 20000;
}

export function isValidPgpVerifyPayload(challengeId: unknown, signature: unknown): boolean {
  return isValidPgpChallengeId(challengeId) && isValidPgpSignatureArmor(signature);
}
