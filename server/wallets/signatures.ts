import { createPublicKey, verify as verifyEd25519 } from "node:crypto";
import { PublicKey } from "@solana/web3.js";
import { SigningKey, getBytes, hashMessage, ripemd160, sha256, verifyMessage } from "ethers";
import { normalizeDogeAddress, normalizeEvmAddress, normalizeSolanaAddress } from "./addresses";

const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const ED25519_SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");

export function verifyEvmPersonalSign(address: string, message: string, signature: string): boolean {
  try {
    const recovered = verifyMessage(message, signature);
    return normalizeEvmAddress(recovered) === normalizeEvmAddress(address);
  } catch {
    return false;
  }
}

export function decodeSignatureBytes(signature: string): Uint8Array {
  const trimmed = signature.trim();
  if (/^[0-9a-fA-F]+$/.test(trimmed) && trimmed.length % 2 === 0) {
    return Uint8Array.from(Buffer.from(trimmed, "hex"));
  }
  return Uint8Array.from(Buffer.from(trimmed, "base64"));
}

export function verifySolanaSignMessage(address: string, message: string, signature: string): boolean {
  try {
    const pubkey = new PublicKey(normalizeSolanaAddress(address)).toBytes();
    const sig = decodeSignatureBytes(signature);
    if (sig.length !== 64) return false;
    const key = createPublicKey({
      key: Buffer.concat([ED25519_SPKI_PREFIX, Buffer.from(pubkey)]),
      format: "der",
      type: "spki",
    });
    return verifyEd25519(null, Buffer.from(message, "utf8"), key, Buffer.from(sig));
  } catch {
    return false;
  }
}

function encodeVarInt(value: number): Buffer {
  if (value < 0xfd) return Buffer.from([value]);
  if (value <= 0xffff) {
    const buf = Buffer.alloc(3);
    buf[0] = 0xfd;
    buf.writeUInt16LE(value, 1);
    return buf;
  }
  const buf = Buffer.alloc(5);
  buf[0] = 0xfe;
  buf.writeUInt32LE(value, 1);
  return buf;
}

export function dogecoinMessageHash(message: string): string {
  const prefix = Buffer.from("Dogecoin Signed Message:\n", "utf8");
  const body = Buffer.from(message, "utf8");
  const payload = Buffer.concat([encodeVarInt(prefix.length), prefix, encodeVarInt(body.length), body]);
  return sha256(getBytes(sha256(payload)));
}

function decodeBase58(value: string): Buffer {
  let zeros = 0;
  while (zeros < value.length && value[zeros] === "1") zeros += 1;
  const digits = [0];
  for (const char of value) {
    const digit = BASE58.indexOf(char);
    if (digit < 0) throw new Error("Invalid base58");
    let carry = digit;
    for (let i = 0; i < digits.length; i += 1) {
      carry += digits[i]! * 58;
      digits[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      digits.push(carry & 0xff);
      carry >>= 8;
    }
  }
  const bytes = Buffer.alloc(zeros + digits.length);
  for (let i = 0; i < digits.length; i += 1) {
    bytes[bytes.length - 1 - i] = digits[i]!;
  }
  return bytes;
}

function encodeBase58(bytes: Buffer): string {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros += 1;
  const digits = [0];
  for (const byte of bytes) {
    let carry = byte;
    for (let i = 0; i < digits.length; i += 1) {
      carry += digits[i]! << 8;
      digits[i] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  return "1".repeat(zeros) + digits.reverse().map((digit) => BASE58[digit]).join("");
}

function hash160(data: Uint8Array): Buffer {
  return Buffer.from(ripemd160(sha256(data)).slice(2), "hex");
}

function dogeAddressFromPublicKey(publicKey: Uint8Array, version: number): string {
  const payload = Buffer.concat([Buffer.from([version]), hash160(publicKey)]);
  const checksum = Buffer.from(sha256(getBytes(sha256(payload))).slice(2), "hex").subarray(0, 4);
  return encodeBase58(Buffer.concat([payload, checksum]));
}

function compressedAndUncompressed(publicKey: string): Uint8Array[] {
  const uncompressed = getBytes(publicKey);
  const compressed = getBytes(SigningKey.computePublicKey(publicKey, true));
  return [compressed, uncompressed];
}

export function dogeAddressVersion(address: string): number {
  const decoded = decodeBase58(normalizeDogeAddress(address));
  if (decoded.length < 5) throw new Error("Invalid Dogecoin address.");
  return decoded[0]!;
}

export function verifyDogeSignedMessage(address: string, message: string, signature: string): boolean {
  try {
    const normalized = normalizeDogeAddress(address);
    const version = dogeAddressVersion(normalized);
    const raw = decodeSignatureBytes(signature);
    if (raw.length !== 65) return false;
    const recovery = raw[0]! >= 31 ? raw[0]! - 31 : raw[0]! >= 27 ? raw[0]! - 27 : raw[0]!;
    if (recovery < 0 || recovery > 3) return false;
    const digest = dogecoinMessageHash(message);
    const recovered = SigningKey.recoverPublicKey(digest, {
      r: `0x${Buffer.from(raw.subarray(1, 33)).toString("hex")}`,
      s: `0x${Buffer.from(raw.subarray(33, 65)).toString("hex")}`,
      v: recovery + 27,
    });
    return compressedAndUncompressed(recovered).some((key) => dogeAddressFromPublicKey(key, version) === normalized);
  } catch {
    return false;
  }
}

export function evmMessageDigest(message: string): string {
  return hashMessage(message);
}
