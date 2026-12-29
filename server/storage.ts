// Object storage helpers.
// Production prefers S3-compatible storage, including Cloudflare R2.
// Forge remains an optional fallback. If both are unavailable or a write fails,
// bytes are stored in MySQL and served from /manus-storage/{key}.

import { randomUUID } from "node:crypto";
import { ENV } from "./_core/env";
import {
  getObjectStorageBackend,
  getS3SignedGetUrl,
  isObjectStorageConfigured,
  putS3Object,
} from "./_core/objectStorage";
import { fallbackStorageAvailable, putFallbackObject } from "./upload-fallback-store";

function getForgeConfig() {
  const forgeUrl = ENV.forgeApiUrl;
  const forgeKey = ENV.forgeApiKey;

  if (!forgeUrl || !forgeKey) {
    throw new Error(
      "Storage config missing: set S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY, or BUILT_IN_FORGE_API_URL and BUILT_IN_FORGE_API_KEY",
    );
  }

  return { forgeUrl: forgeUrl.replace(/\/+$/, ""), forgeKey };
}

function normalizeKey(relKey: string): string {
  return relKey.replace(/^\/+/, "");
}

function appendHashSuffix(relKey: string): string {
  const hash = randomUUID().replace(/-/g, "").slice(0, 8);
  const lastDot = relKey.lastIndexOf(".");
  if (lastDot === -1) return `${relKey}_${hash}`;
  return `${relKey.slice(0, lastDot)}_${hash}${relKey.slice(lastDot)}`;
}

function toBuffer(data: Buffer | Uint8Array | string) {
  if (typeof data === "string") return Buffer.from(data);
  return Buffer.from(data);
}

export { isObjectStorageConfigured, getObjectStorageBackend };

export async function canStoreUploads() {
  if (isObjectStorageConfigured()) return true;
  return fallbackStorageAvailable();
}

async function putWithFallback(key: string, buffer: Buffer, contentType: string) {
  const backend = getObjectStorageBackend();
  if (backend === "s3") {
    try {
      await putS3Object(key, buffer, contentType);
      return;
    } catch (error) {
      await putFallbackObject(key, buffer, contentType);
      return;
    }
  }

  if (backend === "forge") {
    try {
      const { forgeUrl, forgeKey } = getForgeConfig();
      const presignUrl = new URL("v1/storage/presign/put", forgeUrl + "/");
      presignUrl.searchParams.set("path", key);
      const presignResp = await fetch(presignUrl, {
        headers: { Authorization: `Bearer ${forgeKey}` },
      });
      if (!presignResp.ok) {
        throw new Error(`Storage presign failed (${presignResp.status})`);
      }
      const { url: s3Url } = (await presignResp.json()) as { url: string };
      if (!s3Url) throw new Error("Forge returned empty presign URL");
      const uploadResp = await fetch(s3Url, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: new Uint8Array(buffer),
      });
      if (!uploadResp.ok) {
        throw new Error(`Storage upload to S3 failed (${uploadResp.status})`);
      }
      return;
    } catch {
      await putFallbackObject(key, buffer, contentType);
      return;
    }
  }

  await putFallbackObject(key, buffer, contentType);
}

export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream",
): Promise<{ key: string; url: string }> {
  const key = appendHashSuffix(normalizeKey(relKey));
  const buffer = toBuffer(data);
  await putWithFallback(key, buffer, contentType);
  return { key, url: `/manus-storage/${key}` };
}

export async function storageGet(relKey: string): Promise<{ key: string; url: string }> {
  const key = normalizeKey(relKey);
  return { key, url: `/manus-storage/${key}` };
}

export async function storageGetSignedUrl(relKey: string): Promise<string> {
  const key = normalizeKey(relKey);
  if (getObjectStorageBackend() === "s3") {
    return getS3SignedGetUrl(key);
  }

  const { forgeUrl, forgeKey } = getForgeConfig();
  const getUrl = new URL("v1/storage/presign/get", forgeUrl + "/");
  getUrl.searchParams.set("path", key);

  const resp = await fetch(getUrl, {
    headers: { Authorization: `Bearer ${forgeKey}` },
  });

  if (!resp.ok) {
    const msg = await resp.text().catch(() => resp.statusText);
    throw new Error(`Storage signed URL failed (${resp.status}): ${msg}`);
  }

  const { url } = (await resp.json()) as { url: string };
  return url;
}
