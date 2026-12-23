import { createHash, createHmac, randomBytes } from "node:crypto";

export function createArcadeSeed() {
  return randomBytes(32).toString("hex");
}

export function hashArcadeSeed(serverSeed: string) {
  return createHash("sha256").update(serverSeed).digest("hex");
}

export function arcadeDigest(serverSeed: string, clientSeed: string, nonce: number) {
  return createHmac("sha256", serverSeed).update(`${clientSeed}:${nonce}`).digest("hex");
}

export function sha256Hex(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
