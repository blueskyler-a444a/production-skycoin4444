export const IMAGE_ACCEPT =
  "image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif";

export const IMAGE_MAX_EDGE = 2048;
export const IMAGE_CLIENT_MAX_BYTES = 25 * 1024 * 1024;
export const IMAGE_UPLOAD_MAX_BYTES = 8 * 1024 * 1024;
export const VIDEO_UPLOAD_MAX_BYTES = 32 * 1024 * 1024;
export const BOARD_IMAGE_MAX_BYTES = 400_000;

export const ALLOWED_IMAGE_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export type AllowedImageMime = (typeof ALLOWED_IMAGE_MIMES)[number];

export function isHeicMime(mime: string | null | undefined, filename = ""): boolean {
  const type = (mime || "").toLowerCase();
  const name = filename.toLowerCase();
  return (
    type === "image/heic" ||
    type === "image/heif" ||
    type === "image/heic-sequence" ||
    type === "image/heif-sequence" ||
    name.endsWith(".heic") ||
    name.endsWith(".heif")
  );
}

export function normalizeImageMime(mime: string | null | undefined): string {
  const type = (mime || "").toLowerCase().trim();
  if (type === "image/jpg") return "image/jpeg";
  return type;
}

export function extensionForMime(mime: string): string {
  switch (normalizeImageMime(mime)) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/gif":
      return "gif";
    case "video/mp4":
      return "mp4";
    case "video/webm":
      return "webm";
    case "video/quicktime":
      return "mov";
    default:
      return "bin";
  }
}
