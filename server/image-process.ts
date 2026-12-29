import {
  ALLOWED_IMAGE_MIMES,
  IMAGE_UPLOAD_MAX_BYTES,
  VIDEO_UPLOAD_MAX_BYTES,
  extensionForMime,
  isHeicMime,
  normalizeImageMime,
  type AllowedImageMime,
} from "@shared/image-upload";

export type DetectedMedia = {
  mime: string;
  kind: "image" | "video" | "heic" | "unknown";
};

function startsWith(buffer: Buffer, bytes: number[], offset = 0): boolean {
  if (buffer.length < offset + bytes.length) return false;
  return bytes.every((value, index) => buffer[offset + index] === value);
}

function ascii(buffer: Buffer, start: number, length: number): string {
  return buffer.subarray(start, start + length).toString("ascii");
}

export function detectMediaType(buffer: Buffer): DetectedMedia {
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return { mime: "image/jpeg", kind: "image" };
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mime: "image/png", kind: "image" };
  }
  if (ascii(buffer, 0, 6) === "GIF87a" || ascii(buffer, 0, 6) === "GIF89a") {
    return { mime: "image/gif", kind: "image" };
  }
  if (ascii(buffer, 0, 4) === "RIFF" && ascii(buffer, 8, 4) === "WEBP") {
    return { mime: "image/webp", kind: "image" };
  }
  if (buffer.length >= 12 && ascii(buffer, 4, 4) === "ftyp") {
    const brand = ascii(buffer, 8, 4).toLowerCase();
    if (["heic", "heif", "mif1", "msf1", "heix", "hevc"].includes(brand)) {
      return { mime: "image/heic", kind: "heic" };
    }
    if (["isom", "iso2", "mp41", "mp42", "avc1", "M4V ", "M4A "].includes(brand) || brand.startsWith("mp4")) {
      return { mime: "video/mp4", kind: "video" };
    }
    if (brand === "qt  ") return { mime: "video/quicktime", kind: "video" };
  }
  if (startsWith(buffer, [0x1a, 0x45, 0xdf, 0xa3])) return { mime: "video/webm", kind: "video" };
  return { mime: "application/octet-stream", kind: "unknown" };
}

export function stripJpegExif(buffer: Buffer): Buffer {
  if (!startsWith(buffer, [0xff, 0xd8])) return buffer;
  const parts: Buffer[] = [buffer.subarray(0, 2)];
  let offset = 2;
  while (offset + 3 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      parts.push(buffer.subarray(offset));
      break;
    }
    const marker = buffer[offset + 1];
    if (marker === 0xda) {
      parts.push(buffer.subarray(offset));
      break;
    }
    if (marker === 0xd9) {
      parts.push(buffer.subarray(offset, offset + 2));
      break;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(buffer.subarray(offset, offset + 2));
      offset += 2;
      continue;
    }
    const size = buffer.readUInt16BE(offset + 2);
    if (size < 2 || offset + 2 + size > buffer.length) {
      parts.push(buffer.subarray(offset));
      break;
    }
    const isExifOrXmp = marker === 0xe1;
    const isIptc = marker === 0xed;
    if (!isExifOrXmp && !isIptc) {
      parts.push(buffer.subarray(offset, offset + 2 + size));
    }
    offset += 2 + size;
  }
  return Buffer.concat(parts);
}

export function stripPngExif(buffer: Buffer): Buffer {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buffer.length < 8 || !buffer.subarray(0, 8).equals(signature)) return buffer;
  const parts: Buffer[] = [signature];
  let offset = 8;
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = ascii(buffer, offset + 4, 4);
    const end = offset + 12 + length;
    if (end > buffer.length) return buffer;
    if (type !== "eXIf" && type !== "tEXt" && type !== "zTXt" && type !== "iTXt") {
      parts.push(buffer.subarray(offset, end));
    }
    offset = end;
    if (type === "IEND") break;
  }
  return Buffer.concat(parts);
}

export class ImageUploadError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function prepareUploadedMedia(
  buffer: Buffer,
  declaredMime?: string,
  filename?: string,
  options?: { allowVideo?: boolean },
): { buffer: Buffer; mime: string; ext: string } {
  if (!buffer.length) throw new ImageUploadError("Upload payload is empty");
  const detected = detectMediaType(buffer);
  const declared = normalizeImageMime(declaredMime);

  if (detected.kind === "heic" || isHeicMime(declared, filename)) {
    throw new ImageUploadError(
      "This photo is HEIC/HEIF. Convert it to JPEG or PNG, or upload from Safari which can convert it automatically.",
    );
  }

  if (detected.kind === "image") {
    if (buffer.length > IMAGE_UPLOAD_MAX_BYTES) {
      throw new ImageUploadError("Image exceeds the 8 MB limit after processing", 413);
    }
    let cleaned = buffer;
    if (detected.mime === "image/jpeg") cleaned = stripJpegExif(buffer);
    if (detected.mime === "image/png") cleaned = stripPngExif(buffer);
    return { buffer: cleaned, mime: detected.mime, ext: extensionForMime(detected.mime) };
  }

  if (options?.allowVideo && detected.kind === "video") {
    if (buffer.length > VIDEO_UPLOAD_MAX_BYTES) {
      throw new ImageUploadError("Video exceeds the 32 MB upload limit", 413);
    }
    return { buffer, mime: detected.mime, ext: extensionForMime(detected.mime) };
  }

  if (declared && (ALLOWED_IMAGE_MIMES as readonly string[]).includes(declared as AllowedImageMime)) {
    throw new ImageUploadError("File contents do not match a supported image type");
  }

  throw new ImageUploadError("Unsupported file type. Use JPEG, PNG, WEBP, or GIF.");
}

export function decodeBase64Payload(data: string): Buffer {
  const raw = data.includes(",") ? data.slice(data.indexOf(",") + 1) : data;
  const cleaned = raw.replace(/\s/g, "");
  if (!cleaned) throw new ImageUploadError("Upload payload is empty");
  return Buffer.from(cleaned, "base64");
}

export function parseDataUrl(value: string): { mime: string; buffer: Buffer } | null {
  const match = /^data:([^;,]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(value.trim());
  if (!match) return null;
  return { mime: normalizeImageMime(match[1]), buffer: Buffer.from(match[2].replace(/\s/g, ""), "base64") };
}
