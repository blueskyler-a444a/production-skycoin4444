import { createHash, randomBytes } from "node:crypto";
import * as openpgp from "openpgp";

export type ImpactSigningKeys = {
  privateKeyArmored: string;
  publicKeyArmored: string;
};

let cachedKeys: ImpactSigningKeys | null = null;

export function sha256Hex(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function hashAbuseKey(kind: "device" | "ip", value: string) {
  const secret = process.env.JWT_SECRET || "sprint82-dev-abuse-secret";
  return sha256Hex(`${kind}:${secret}:${value.trim().toLowerCase()}`);
}

export function randomCode(length = 10) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(length);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

export async function getImpactSigningKeys(): Promise<ImpactSigningKeys> {
  if (process.env.IMPACT_PGP_PRIVATE_KEY && process.env.IMPACT_PGP_PUBLIC_KEY) {
    return {
      privateKeyArmored: process.env.IMPACT_PGP_PRIVATE_KEY,
      publicKeyArmored: process.env.IMPACT_PGP_PUBLIC_KEY,
    };
  }
  if (cachedKeys) return cachedKeys;
  const generated = await openpgp.generateKey({
    type: "ecc",
    curve: "curve25519Legacy",
    userIDs: [{ name: "SKYCOIN4444 Impact Receipts", email: "impact@skycoin4444.local" }],
    format: "armored",
  });
  cachedKeys = {
    privateKeyArmored: generated.privateKey,
    publicKeyArmored: generated.publicKey,
  };
  return cachedKeys;
}

export async function signImpactPayload(payload: string) {
  const keys = await getImpactSigningKeys();
  const privateKey = await openpgp.readPrivateKey({ armoredKey: keys.privateKeyArmored });
  const message = await openpgp.createMessage({ text: payload });
  const signature = await openpgp.sign({
    message,
    signingKeys: privateKey,
    detached: true,
    format: "armored",
  });
  return {
    sha256: sha256Hex(payload),
    signature,
    publicKey: keys.publicKeyArmored,
  };
}

export async function verifyImpactSignature(input: {
  payload: string;
  sha256: string;
  signature: string | null;
  publicKey: string | null;
}) {
  const digest = sha256Hex(input.payload);
  if (digest !== input.sha256) {
    return { ok: false as const, hashMatches: false, signatureValid: false, message: "SHA-256 receipt hash does not match the stored payload." };
  }
  if (!input.signature || !input.publicKey) {
    return { ok: false as const, hashMatches: true, signatureValid: false, message: "Receipt hash matches, but no PGP signature is stored." };
  }
  try {
    const publicKey = await openpgp.readKey({ armoredKey: input.publicKey });
    const message = await openpgp.createMessage({ text: input.payload });
    const signature = await openpgp.readSignature({ armoredSignature: input.signature });
    const verification = await openpgp.verify({ message, signature, verificationKeys: publicKey });
    await verification.signatures[0]?.verified;
    return { ok: true as const, hashMatches: true, signatureValid: true, message: "SHA-256 hash and PGP signature both verify." };
  } catch (error) {
    return {
      ok: false as const,
      hashMatches: true,
      signatureValid: false,
      message: error instanceof Error ? error.message : "PGP signature verification failed.",
    };
  }
}

export function resetImpactSigningKeysForTests() {
  cachedKeys = null;
}
