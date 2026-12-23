/**
 * Founder / operator PGP admin matching.
 * Public fingerprints only. Private keys are never accepted, stored, or logged.
 */

export const FOUNDER_PGP_FINGERPRINT = "B5C08302B78CB9A58DC1A9EB921980C1121F358B";

export const FOUNDER_ADMIN_PROFILE = {
  name: "Skyler blue Spillers",
  displayName: "Skyler blue Spillers",
  username: "skylerblue4444",
  email: "iitrskylerblue4444@gmail.com",
  fingerprint: FOUNDER_PGP_FINGERPRINT,
} as const;

/** Armored founder PUBLIC KEY only. Used to bootstrap Decrypt-a-Code login. */
export const FOUNDER_PGP_PUBLIC_KEY = `-----BEGIN PGP PUBLIC KEY BLOCK-----
Comment: PGPony - PGPony.app

xjMEaywRjhYJKwYBBAHaRw8BAQdAaYGcEX/EK/78GPdqJcFPCTk/uBXn9uhgjnVF
xrot+AXNM1NreWxlciBibHVlIFNwaWxsZXJzIDxpaXRyc2t5bGVyYmx1ZTQ0NDRA
Z21haWwuY29tPsKIBBMWCAAwBYJrLBGOAhsDBAsJCAcEFQgJChYhBLXAgwK3jLml
jcGp65IZgMESHzWLBQkDww/AAAoJEJIZgMESHzWLnJIBAPDZeaGvSE9rs1RISP4k
c6j6V1u3ZBhoWAJAt83ELe14AQDRjJKq9bLChLxWTKEOyOyoye9itADMyfoLoH3f
ZAHUA844BGssEY4SCisGAQQBl1UBBQEBB0BUbnhwMN0rqgmv94HsZtU7BJKe8yxx
5bAJBIQfzOWHQgMBCAfCYQQYFggACQWCaywRjgIbDAAKCRCSGYDBEh81ixlIAP4u
WPEOWPXKLHBs9X6yimIcJ8yZYrT2xDVjA6TLdDsvwgEA9zPGBWhVYSYjytoev7A9
S5F5B07StgUXZHO/z9KZbg8=
=TShx
-----END PGP PUBLIC KEY BLOCK-----`;

const FINGERPRINT_PATTERN = /^[A-F0-9]{40,64}$/;

export function normalizePgpFingerprint(value: string | null | undefined): string {
  return String(value ?? "")
    .trim()
    .replace(/^pgp:/i, "")
    .replace(/\s/g, "")
    .toUpperCase();
}

export function isFortyCharFingerprint(value: string): boolean {
  return FINGERPRINT_PATTERN.test(normalizePgpFingerprint(value));
}

export function fingerprintFromOpenId(openId: string | null | undefined): string | null {
  const raw = String(openId ?? "").trim();
  if (!raw) return null;
  const normalized = normalizePgpFingerprint(raw);
  return FINGERPRINT_PATTERN.test(normalized) ? normalized : null;
}

export function parseAdminPgpFingerprints(
  raw: string | undefined = process.env.ADMIN_PGP_FINGERPRINTS,
): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const fingerprint = normalizePgpFingerprint(part);
    if (FINGERPRINT_PATTERN.test(fingerprint)) seen.add(fingerprint);
  }
  return [...seen];
}

export function ownerOpenIdFingerprint(
  ownerOpenId: string | undefined = process.env.OWNER_OPEN_ID,
): string | null {
  return fingerprintFromOpenId(ownerOpenId);
}

export function isAdminPgpFingerprint(
  fingerprint: string | null | undefined,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const normalized = normalizePgpFingerprint(fingerprint);
  if (!FINGERPRINT_PATTERN.test(normalized)) return false;
  if (normalized === FOUNDER_PGP_FINGERPRINT) return true;
  if (parseAdminPgpFingerprints(env.ADMIN_PGP_FINGERPRINTS).includes(normalized)) return true;
  const ownerFingerprint = ownerOpenIdFingerprint(env.OWNER_OPEN_ID);
  return ownerFingerprint === normalized;
}

export function shouldPromoteOpenIdToAdmin(
  openId: string | null | undefined,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const rawOpenId = String(openId ?? "").trim();
  if (!rawOpenId) return false;
  const owner = String(env.OWNER_OPEN_ID ?? "").trim();
  if (owner && rawOpenId === owner) return true;
  const fingerprint = fingerprintFromOpenId(rawOpenId);
  if (fingerprint && isAdminPgpFingerprint(fingerprint, env)) return true;
  if (owner && fingerprintFromOpenId(owner) && rawOpenId === `pgp:${fingerprintFromOpenId(owner)}`) return true;
  return false;
}

export function founderPublicKeyContainsPrivateMaterial(armored = FOUNDER_PGP_PUBLIC_KEY): boolean {
  return /BEGIN PGP PRIVATE KEY/i.test(armored);
}
