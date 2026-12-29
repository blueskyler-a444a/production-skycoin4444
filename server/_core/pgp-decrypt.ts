import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import * as openpgp from "openpgp";
import { readArmoredPublicKey } from "./pgp-crypto";

export const DECRYPT_CODE_TTL_MS = 10 * 60 * 1000;
export const DECRYPT_CODE_PATTERN = /^SKY-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function normalizeDecryptCode(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

export function generateDecryptCode(): string {
  const chars: string[] = [];
  while (chars.length < 8) {
    const bytes = randomBytes(16);
    for (const byte of bytes) {
      if (byte >= 256 - (256 % ALPHABET.length)) continue;
      chars.push(ALPHABET[byte % ALPHABET.length]!);
      if (chars.length === 8) break;
    }
  }
  return `SKY-${chars.slice(0, 4).join("")}-${chars.slice(4).join("")}`;
}

export function hashDecryptCode(code: string): string {
  return createHash("sha256").update(normalizeDecryptCode(code), "utf8").digest("hex");
}

export function decryptCodesMatch(submitted: string, storedHash: string): boolean {
  const left = Buffer.from(hashDecryptCode(submitted), "hex");
  const right = Buffer.from(storedHash, "hex");
  if (left.length !== 32 || right.length !== 32) return false;
  return timingSafeEqual(left, right);
}

export function extractDecryptCode(plaintext: string): string | null {
  const match = normalizeDecryptCode(plaintext).match(/SKY-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}/);
  return match?.[0] ?? null;
}

export function buildDecryptChallengeText(options: {
  purpose: "login" | "register" | "link";
  username?: string | null;
  fingerprint: string;
  code: string;
  expiresAt: Date;
  antiPhishingPhrase?: string | null;
}): string {
  const lines = [
    "SKYCOIN4444 DECRYPT-A-CODE",
    `Purpose: ${options.purpose === "register" ? "Create this PGP account" : options.purpose === "link" ? "Link this PGP key to the signed-in account" : "Authenticate this account only"}`,
    options.username ? `Handle: @${options.username}` : null,
    `Fingerprint: ${options.fingerprint}`,
    `Code: ${options.code}`,
    `Expires: ${options.expiresAt.toISOString()}`,
    "This code is single-use. Decrypt it with your private key. Never paste a private key into the website.",
  ].filter((line): line is string => Boolean(line));
  if (options.antiPhishingPhrase) {
    lines.push(`Anti-phishing phrase: ${options.antiPhishingPhrase}`);
    lines.push("If that phrase is unfamiliar, leave this site.");
  }
  return lines.join("\n");
}

export async function encryptChallengeToPublicKey(publicKeyArmored: string, plaintext: string): Promise<string> {
  const encryptionKey = await readArmoredPublicKey(publicKeyArmored);
  const encrypted = await openpgp.encrypt({
    message: await openpgp.createMessage({ text: plaintext }),
    encryptionKeys: encryptionKey,
    format: "armored",
  });
  return String(encrypted);
}

export async function decryptChallengeForTests(options: {
  privateKeyArmored: string;
  encryptedMessage: string;
  passphrase?: string;
}): Promise<string> {
  const privateKey = await openpgp.readPrivateKey({ armoredKey: options.privateKeyArmored });
  const decryptionKeys = options.passphrase
    ? await openpgp.decryptKey({ privateKey, passphrase: options.passphrase })
    : privateKey;
  const message = await openpgp.readMessage({ armoredMessage: options.encryptedMessage });
  const { data } = await openpgp.decrypt({ message, decryptionKeys, format: "utf8" });
  return String(data);
}
