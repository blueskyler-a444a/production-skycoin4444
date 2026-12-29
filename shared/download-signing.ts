import { createHmac, timingSafeEqual } from "node:crypto";

export const DOWNLOAD_LINK_TTL_SECONDS = 15 * 60;

export type DownloadClaims = {
  sku: string;
  userId: number;
  file: string;
  exp: number;
};

function signingSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new Error("JWT_SECRET is required to sign download links");
  }
  return secret;
}

export function canonicalDownloadPayload(claims: DownloadClaims) {
  return `${claims.sku}|${claims.userId}|${claims.file}|${claims.exp}`;
}

export function signDownloadClaims(claims: DownloadClaims, secret = signingSecret()) {
  return createHmac("sha256", secret).update(canonicalDownloadPayload(claims)).digest("hex");
}

export function verifyDownloadClaims(
  claims: DownloadClaims,
  signature: string,
  nowSeconds = Math.floor(Date.now() / 1000),
  secret = signingSecret(),
) {
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) {
    return { ok: false as const, reason: "malformed" as const };
  }
  if (!Number.isSafeInteger(claims.exp) || claims.exp <= nowSeconds) {
    return { ok: false as const, reason: "expired" as const };
  }
  const expected = signDownloadClaims(claims, secret);
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(signature, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false as const, reason: "mismatch" as const };
  }
  return { ok: true as const };
}

export function buildDownloadQuery(claims: DownloadClaims, secret = signingSecret()) {
  const sig = signDownloadClaims(claims, secret);
  const params = new URLSearchParams({
    sku: claims.sku,
    uid: String(claims.userId),
    file: claims.file,
    exp: String(claims.exp),
    sig,
  });
  return params.toString();
}
