import fs from "node:fs";
import path from "node:path";
import type { Express, Response } from "express";
import { ENV } from "./env";

const LOCAL_FALLBACKS: Record<string, string> = {
  "skyler-tesla_b5964549.png": "media/founder-lifestyle.svg",
  "skyler-spillers-profile_06dba1f2.png": "media/founder-portrait.svg",
  "Screenshot_20260618-004749_Facebook_a1b2c3d4.png": "media/founder-portrait.svg",
  "skyler-family_435e8f25.png": "media/photo-placeholder.svg",
  "skyler-cards_dc0c415b.png": "media/photo-placeholder.svg",
  "chess_5c5be010.png": "media/photo-placeholder.svg",
  "nikes_fa893a4d.png": "media/photo-placeholder.svg",
  "innovative-it_e43e1089.png": "media/photo-placeholder.svg",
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
  res.set("Content-Type", "image/svg+xml; charset=utf-8");
  res.sendFile(file);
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

    if (!ENV.forgeApiUrl || !ENV.forgeApiKey) {
      if (sendLocalFallback(res, key)) return;
      res.status(503).send("Storage proxy not configured");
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
        if (sendLocalFallback(res, key)) return;
        res.status(502).send("Storage backend error");
        return;
      }

      const { url } = (await forgeResp.json()) as { url: string };
      if (!url) {
        if (sendLocalFallback(res, key)) return;
        res.status(502).send("Empty signed URL from backend");
        return;
      }

      res.set("Cache-Control", "no-store");
      res.redirect(307, url);
    } catch (err) {
      console.error("[StorageProxy] failed:", err);
      if (sendLocalFallback(res, key)) return;
      res.status(502).send("Storage proxy error");
    }
  });
}
