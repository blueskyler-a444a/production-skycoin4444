import { createCipheriv, createECDH, createHmac, createPrivateKey, createSign, randomBytes } from "node:crypto";

function b64url(input: Buffer | string) {
  const buf = typeof input === "string" ? Buffer.from(input) : input;
  return buf.toString("base64url");
}

function fromB64url(value: string) {
  return Buffer.from(value, "base64url");
}

function hmac(key: Buffer, data: Buffer) {
  return createHmac("sha256", key).update(data).digest();
}

function hkdfExtract(salt: Buffer, ikm: Buffer) {
  return hmac(salt, ikm);
}

function hkdfExpand(prk: Buffer, info: Buffer, length: number) {
  const blocks: Buffer[] = [];
  let prev: Buffer = Buffer.alloc(0);
  let counter = 1;
  while (Buffer.concat(blocks).length < length) {
    prev = hmac(prk, Buffer.concat([prev, info, Buffer.from([counter])]));
    blocks.push(prev);
    counter += 1;
  }
  return Buffer.concat(blocks).subarray(0, length);
}

export function vapidConfigured() {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

export function getVapidPublicKey() {
  return process.env.VAPID_PUBLIC_KEY?.trim() || "";
}

function derToJose(signature: Buffer) {
  if (signature.length === 64) return signature;
  let offset = 2;
  if (signature[1] & 0x80) offset += signature[1] & 0x7f;
  if (signature[offset] !== 0x02) throw new Error("Invalid ECDSA signature.");
  const rLen = signature[offset + 1];
  let r = signature.subarray(offset + 2, offset + 2 + rLen);
  offset = offset + 2 + rLen;
  if (signature[offset] !== 0x02) throw new Error("Invalid ECDSA signature.");
  const sLen = signature[offset + 1];
  let s = signature.subarray(offset + 2, offset + 2 + sLen);
  if (r.length > 32) r = r.subarray(r.length - 32);
  if (s.length > 32) s = s.subarray(s.length - 32);
  return Buffer.concat([Buffer.alloc(32 - r.length), r, Buffer.alloc(32 - s.length), s]);
}

function privateKeyFromVapid(privateKeyB64: string, publicKeyB64: string) {
  const d = fromB64url(privateKeyB64);
  const pub = fromB64url(publicKeyB64);
  if (d.length !== 32 || pub.length !== 65 || pub[0] !== 0x04) {
    throw new Error("VAPID keys must be URL-safe base64 P-256 values.");
  }
  const jwk = {
    kty: "EC",
    crv: "P-256",
    d: b64url(d),
    x: b64url(pub.subarray(1, 33)),
    y: b64url(pub.subarray(33, 65)),
  };
  return createPrivateKey({ key: jwk, format: "jwk" });
}

export function createVapidAuthorization(audience: string) {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim() ?? "";
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() ?? "";
  if (!publicKey || !privateKey) {
    throw new Error("VAPID keys are not configured.");
  }
  const header = b64url(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const payload = b64url(JSON.stringify({
    aud: audience,
    exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
    sub: process.env.VAPID_SUBJECT || "mailto:noreply@skycoin4444.com",
  }));
  const unsigned = `${header}.${payload}`;
  const signer = createSign("SHA256");
  signer.update(unsigned);
  signer.end();
  const jose = derToJose(signer.sign(privateKeyFromVapid(privateKey, publicKey)));
  return {
    authorization: `vapid t=${unsigned}.${b64url(jose)}, k=${publicKey}`,
    publicKey,
  };
}

export function encryptAes128Gcm(payload: Buffer, p256dh: string, auth: string) {
  const userPublic = fromB64url(p256dh);
  const userAuth = fromB64url(auth);
  if (userPublic.length !== 65 || userPublic[0] !== 0x04) {
    throw new Error("Subscription p256dh key is invalid.");
  }
  if (userAuth.length < 16) {
    throw new Error("Subscription auth secret is invalid.");
  }
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  const localPublic = ecdh.getPublicKey();
  const shared = ecdh.computeSecret(userPublic);
  const salt = randomBytes(16);
  const prk = hkdfExtract(userAuth, shared);
  const info = Buffer.concat([
    Buffer.from("WebPush: info\0", "utf8"),
    userPublic,
    localPublic,
  ]);
  const ikm = hkdfExpand(prk, info, 32);
  const prk2 = hkdfExtract(salt, ikm);
  const cek = hkdfExpand(prk2, Buffer.from("Content-Encoding: aes128gcm\0", "utf8"), 16);
  const nonce = hkdfExpand(prk2, Buffer.from("Content-Encoding: nonce\0", "utf8"), 12);
  const padded = Buffer.concat([payload, Buffer.from([0x02])]);
  const cipher = createCipheriv("aes-128-gcm", cek, nonce);
  const encrypted = Buffer.concat([cipher.update(padded), cipher.final(), cipher.getAuthTag()]);
  const rs = Buffer.alloc(4);
  rs.writeUInt32BE(4096, 0);
  return Buffer.concat([salt, rs, Buffer.from([localPublic.length]), localPublic, encrypted]);
}

export async function sendWebPush(input: {
  endpoint: string;
  p256dh: string;
  auth: string;
  payload: Record<string, unknown>;
}) {
  if (!vapidConfigured()) {
    return { success: false as const, fallback: true as const, message: "VAPID keys are not configured." };
  }
  const audience = new URL(input.endpoint).origin;
  const vapid = createVapidAuthorization(audience);
  const body = encryptAes128Gcm(Buffer.from(JSON.stringify(input.payload), "utf8"), input.p256dh, input.auth);
  const response = await fetch(input.endpoint, {
    method: "POST",
    headers: {
      Authorization: vapid.authorization,
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: "60",
      Urgency: "normal",
    },
    body,
  });
  if (response.status === 404 || response.status === 410) {
    return { success: false as const, gone: true as const, status: response.status };
  }
  if (!response.ok) {
    return { success: false as const, status: response.status, message: `Push service returned ${response.status}.` };
  }
  return { success: true as const, status: response.status };
}
