import { storagePut } from "./storage";
import { decodeBase64Payload, ImageUploadError, parseDataUrl, prepareUploadedMedia } from "./image-process";

export async function persistImageBuffer(params: {
  userId: number;
  folder: string;
  buffer: Buffer;
  declaredMime?: string;
  filename?: string;
  allowVideo?: boolean;
}): Promise<{ key: string; url: string; mime: string }> {
  const prepared = prepareUploadedMedia(params.buffer, params.declaredMime, params.filename, {
    allowVideo: params.allowVideo,
  });
  const stored = await storagePut(
    `${params.folder}/${params.userId}/${Date.now()}.${prepared.ext}`,
    prepared.buffer,
    prepared.mime,
  );
  return { ...stored, mime: prepared.mime };
}

export async function persistIncomingMediaUrl(
  userId: number,
  mediaUrl: string | null | undefined,
  folder: string,
): Promise<string | null> {
  if (!mediaUrl) return null;
  const trimmed = mediaUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/manus-storage/") || trimmed.startsWith("/media/")) return trimmed;
  if (/^https:\/\//i.test(trimmed)) return trimmed;
  const parsed = parseDataUrl(trimmed);
  if (!parsed) {
    throw new ImageUploadError("Media must be an uploaded image URL.");
  }
  const stored = await persistImageBuffer({
    userId,
    folder,
    buffer: parsed.buffer,
    declaredMime: parsed.mime,
  });
  return stored.url;
}

export function decodeUploadData(data: string): Buffer {
  return decodeBase64Payload(data);
}
