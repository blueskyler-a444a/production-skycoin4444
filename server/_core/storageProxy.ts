import fs from "node:fs";
import path from "node:path";
import type { Express, Response } from "express";
import { ENV } from "./env";
import { getObjectStorageBackend, getS3Object } from "./objectStorage";
import { getFallbackObject } from "../upload-fallback-store";

const LOCAL_FALLBACKS: Record<string, string> = {
  "skyler-tesla_b5964549.png": "media/founder-2-archway.jpg",
  "skyler-spillers-profile_06dba1f2.png": "media/founder-1-glasses.jpg",
  "Screenshot_20260618-004749_Facebook_a1b2c3d4.png": "media/founder-1-glasses.jpg",
  "skyler-family_435e8f25.png": "media/founder-3-garden.jpg",
  "skyler-cards_dc0c415b.png": "media/founder-4-skyline.jpg",
  "chess_5c5be010.png": "media/founder-5-car.jpg",
  "nikes_fa893a4d.png": "media/founder-2-archway.jpg",
  "innovative-it_e43e1089.png": "media/founder-3-garden.jpg",
};

function resolvePublicAsset(relativePath: string) {
  const candidates = [
    path.resolve(process.cwd(), "dist", "public", relativePath),
    path.resolve(process.cwd(), "client", "public", relativePath),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

function sendLocalFallback(res: Response, key: string) {
  const relative = LOCAL_FALLBACKS[key];
  if (!relative) return false;
  const file = resolvePublicAsset(relative);
  if (!file) return false;
  res.set("Cache-Control", "public, max-age=3600");
  res.set("Content-Type", relative.endsWith(".jpg") ? "image/jpeg" : "image/svg+xml; charset=utf-8");
  res.sendFile(file);
  return true;
}

async function sendFallbackObject(res: Response, key: string) {
  const object = await getFallbackObject(key);
  if (!object) return false;
  res.set("Cache-Control", "private, max-age=60");
  res.set("Content-Type", object.contentType);
  res.set("Content-Length", String(object.bytes.length));
  res.send(object.bytes);
  return true;
}

async function sendS3Object(res: Response, key: string) {
  const object = await getS3Object(key);
  if (!object.Body) return false;
  res.set("Cache-Control", "private, max-age=60");
  if (object.ContentType) res.set("Content-Type", object.ContentType);
  if (object.ContentLength != null) res.set("Content-Length", String(object.ContentLength));
  const bytes = await object.Body.transformToByteArray();
  res.send(Buffer.from(bytes));
  return true;
}

export function registerStorageProxy(app: Express) {
  app.get("/manus-storage/*", async (req, res) => {
    const key = (req.params as Record<string, string>)[0];
    if (!key) {
      res.status(400).send("Missing storage key");
      return;
    }
    if (key.includes("..") || key.startsWith("/") || key.includes("\\") || key.includes("\0")) {
      res.status(400).send("Invalid storage key");
      return;
    }

    const backend = getObjectStorageBackend();

    if (backend === "s3") {
      try {
        if (await sendS3Object(res, key)) return;
        if (await sendFallbackObject(res, key)) return;
        if (sendLocalFallback(res, key)) return;
        res.status(404).send("Object not found");
        return;
      } catch (err) {
        const status = typeof err === "object" && err && "$metadata" in err
          ? Number((err as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode)
          : 0;
        const name = err instanceof Error ? err.name : "";
        if (status === 404 || name === "NoSuchKey" || name === "NotFound") {
          if (await sendFallbackObject(res, key)) return;
          if (sendLocalFallback(res, key)) return;
          res.status(404).send("Object not found");
          return;
        }
        console.error("[StorageProxy] s3 error:", err instanceof Error ? err.message : "unknown");
        if (await sendFallbackObject(res, key)) return;
        if (sendLocalFallback(res, key)) return;
        res.status(502).send("Storage backend error");
        return;
      }
    }

    if (await sendFallbackObject(res, key)) return;

    if (backend !== "forge" || !ENV.forgeApiUrl || !ENV.forgeApiKey) {
      if (sendLocalFallback(res, key)) return;
      res.status(404).send("Object not found");
      return;
    }

    try {
      const forgeUrl = new URL(
        "v1/storage/presign/get",
        ENV.forgeApiUrl.replace(/\/+$/, "") + "/",
      );
      forgeUrl.searchParams.set("path", key);

      const forgeResp = await fetch(forgeUrl, {
        headers: { Authorization: `Bearer ${ENV.forgeApiKey}` },
      });

      if (!forgeResp.ok) {
        const body = await forgeResp.text().catch(() => "");
        console.error(`[StorageProxy] forge error: ${forgeResp.status} ${body}`);
        if (await sendFallbackObject(res, key)) return;
        if (sendLocalFallback(res, key)) return;
        res.status(502).send("Storage backend error");
        return;
      }

      const { url } = (await forgeResp.json()) as { url: string };
      if (!url) {
        if (await sendFallbackObject(res, key)) return;
        if (sendLocalFallback(res, key)) return;
        res.status(502).send("Empty signed URL from backend");
        return;
      }

      res.set("Cache-Control", "no-store");
      res.redirect(307, url);
    } catch (err) {
      console.error("[StorageProxy] failed:", err);
      if (await sendFallbackObject(res, key)) return;
      if (sendLocalFallback(res, key)) return;
      res.status(502).send("Storage proxy error");
    }
  });
}
