import type { Request, Response } from "express";
import { isAllowedOrigin } from "./canonical-origin";
import { parseMultipart } from "./multipart";
import { persistImageBuffer, decodeUploadData } from "../media-persist";
import { ImageUploadError } from "../image-process";
import { canStoreUploads } from "../storage";
import { IMAGE_UPLOAD_MAX_BYTES, VIDEO_UPLOAD_MAX_BYTES } from "@shared/image-upload";
import { log } from "./structured-log";

function originRejected(req: Request): boolean {
  const origin = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
  if (origin) return !isAllowedOrigin(origin);
  const referer = typeof req.headers.referer === "string" ? req.headers.referer : undefined;
  if (!referer) return false;
  try {
    return !isAllowedOrigin(new URL(referer).origin);
  } catch {
    return true;
  }
}

async function readRawBody(req: Request, limit: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buf.length;
    if (size > limit) {
      throw new ImageUploadError("Upload exceeds the size limit", 413);
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

export async function handleUploadRequest(req: Request, res: Response) {
  if (originRejected(req)) {
    res.status(403).json({ error: "Request origin is not allowed." });
    return;
  }

  let userId = 0;
  try {
    const { sdk } = await import("./sdk");
    const user = await sdk.authenticateRequest(req as any);
    userId = user.id;
  } catch {
    res.status(401).json({ error: "Authentication required to upload files." });
    return;
  }

  if (!(await canStoreUploads())) {
    res.status(503).json({ error: "File uploads are temporarily unavailable." });
    return;
  }

  try {
    const contentType = String(req.headers["content-type"] || "");
    let filename = "";
    let declaredMime = "";
    let buffer: Buffer | null = null;
    let allowVideo = false;

    if (contentType.includes("multipart/form-data")) {
      const raw = await readRawBody(req, VIDEO_UPLOAD_MAX_BYTES + 1024 * 64);
      const parsed = parseMultipart(raw, contentType);
      const file = parsed.files[0];
      if (!file) {
        res.status(400).json({ error: "Choose a file to upload." });
        return;
      }
      filename = file.filename;
      declaredMime = file.mimeType || parsed.fields.contentType || "";
      buffer = file.buffer;
      allowVideo = declaredMime.startsWith("video/") || /\.(mp4|webm|mov)$/i.test(filename);
    } else {
      filename = typeof req.body?.filename === "string" ? req.body.filename : "";
      declaredMime = typeof req.body?.contentType === "string" ? req.body.contentType : "";
      const data = typeof req.body?.data === "string" ? req.body.data : "";
      if (!filename || !data) {
        res.status(400).json({ error: "filename and data are required" });
        return;
      }
      buffer = decodeUploadData(data);
      allowVideo = declaredMime.startsWith("video/");
    }

    const safeName = filename.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^\.+/, "").slice(0, 80);
    if (!safeName || safeName.includes("..")) {
      res.status(400).json({ error: "Invalid filename" });
      return;
    }
    if (!buffer) {
      res.status(400).json({ error: "Upload payload is empty" });
      return;
    }
    if (!allowVideo && buffer.length > IMAGE_UPLOAD_MAX_BYTES * 3) {
      res.status(413).json({ error: "Image is too large. Choose a photo under 25 MB." });
      return;
    }

    const stored = await persistImageBuffer({
      userId,
      folder: allowVideo ? "uploads/video" : "uploads",
      buffer,
      declaredMime,
      filename: safeName,
      allowVideo,
    });
    res.json({ success: true, key: stored.key, url: stored.url, mimeType: stored.mime });
  } catch (err) {
    if (err instanceof ImageUploadError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    log("error", "upload.failed", { message: err instanceof Error ? err.message : "unknown" });
    res.status(502).json({ error: "Upload failed. Please try again." });
  }
}
