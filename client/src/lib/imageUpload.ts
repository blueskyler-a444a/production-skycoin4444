import {
  BOARD_IMAGE_MAX_BYTES,
  IMAGE_CLIENT_MAX_BYTES,
  IMAGE_MAX_EDGE,
  IMAGE_UPLOAD_MAX_BYTES,
  isHeicMime,
  normalizeImageMime,
} from "@shared/image-upload";

export type PreparedImage = {
  blob: Blob;
  file: File;
  dataUrl: string;
  mimeType: string;
  previewUrl: string;
};

function loadImageElement(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image."));
    };
    image.src = url;
  });
}

async function decodeImage(file: File): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => {
          ctx.drawImage(bitmap, 0, 0, w, h);
          bitmap.close();
        },
      };
    } catch {
      // Fall through to HTMLImageElement for browsers that cannot bitmap-decode HEIC.
    }
  }
  const image = await loadImageElement(file);
  return {
    width: image.naturalWidth || image.width,
    height: image.naturalHeight || image.height,
    draw: (ctx, w, h) => ctx.drawImage(image, 0, 0, w, h),
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not compress that image."))),
      mimeType,
      quality,
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read that image."));
    reader.readAsDataURL(blob);
  });
}

function pickOutputMime(file: File): string {
  const type = normalizeImageMime(file.type);
  if (type === "image/gif") return "image/gif";
  if (type === "image/png") return "image/png";
  const canvas = document.createElement("canvas");
  const supportsWebp = canvas.toDataURL("image/webp").startsWith("data:image/webp");
  return supportsWebp ? "image/webp" : "image/jpeg";
}

export async function prepareImageForUpload(
  file: File,
  options?: { maxEdge?: number; maxBytes?: number; preserveGif?: boolean },
): Promise<PreparedImage> {
  if (!file) throw new Error("Choose an image to upload.");
  if (file.size > IMAGE_CLIENT_MAX_BYTES) {
    throw new Error("That photo is too large. Choose an image under 25 MB.");
  }

  const looksLikeImage =
    file.type.startsWith("image/") ||
    isHeicMime(file.type, file.name) ||
    /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name);
  if (!looksLikeImage) {
    throw new Error("Use a JPEG, PNG, WEBP, GIF, or HEIC photo.");
  }

  if (normalizeImageMime(file.type) === "image/gif" && options?.preserveGif !== false && file.size <= (options?.maxBytes ?? IMAGE_UPLOAD_MAX_BYTES)) {
    const dataUrl = await blobToDataUrl(file);
    return { blob: file, file, dataUrl, mimeType: "image/gif", previewUrl: dataUrl };
  }

  let decoded;
  try {
    decoded = await decodeImage(file);
  } catch {
    if (isHeicMime(file.type, file.name)) {
      throw new Error("This browser cannot open HEIC photos. Convert the photo to JPEG, or try Safari.");
    }
    throw new Error("Could not read that image. Try a JPEG or PNG.");
  }

  const maxEdge = options?.maxEdge ?? IMAGE_MAX_EDGE;
  const scale = Math.min(1, maxEdge / Math.max(decoded.width, decoded.height, 1));
  const width = Math.max(1, Math.round(decoded.width * scale));
  const height = Math.max(1, Math.round(decoded.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not process that image.");
  decoded.draw(ctx, width, height);

  const mimeType = pickOutputMime(file);
  const maxBytes = options?.maxBytes ?? IMAGE_UPLOAD_MAX_BYTES;
  let quality = 0.86;
  let blob = await canvasToBlob(canvas, mimeType, quality);
  while (blob.size > maxBytes && quality > 0.5 && mimeType !== "image/png") {
    quality -= 0.1;
    blob = await canvasToBlob(canvas, mimeType === "image/png" ? "image/jpeg" : mimeType, quality);
  }
  if (blob.size > maxBytes) {
    throw new Error("That image is still too large after compression. Try a smaller photo.");
  }

  const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : blob.type === "image/gif" ? "gif" : "jpg";
  const preparedFile = new File([blob], file.name.replace(/\.[^.]+$/, "") + `.${ext}`, { type: blob.type || mimeType });
  const dataUrl = await blobToDataUrl(preparedFile);
  return {
    blob: preparedFile,
    file: preparedFile,
    dataUrl,
    mimeType: preparedFile.type || mimeType,
    previewUrl: dataUrl,
  };
}

export async function prepareBoardImage(file: File): Promise<string> {
  const prepared = await prepareImageForUpload(file, { maxEdge: 1600, maxBytes: BOARD_IMAGE_MAX_BYTES, preserveGif: true });
  return prepared.dataUrl;
}

export type UploadProgress = {
  url: string;
  key: string;
  mimeType?: string;
};

export function uploadPreparedFile(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadProgress> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");
    xhr.withCredentials = true;
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress?.(Math.max(1, Math.min(99, Math.round((event.loaded / event.total) * 100))));
    };
    xhr.onload = () => {
      const body = xhr.response && typeof xhr.response === "object" ? xhr.response : {};
      if (xhr.status >= 200 && xhr.status < 300 && body.url) {
        onProgress?.(100);
        resolve({ url: body.url, key: body.key, mimeType: body.mimeType });
        return;
      }
      reject(new Error(body.error || "Upload failed. Please try again."));
    };
    xhr.onerror = () => reject(new Error("Network error while uploading. Check your connection and try again."));
    const form = new FormData();
    form.append("file", file, file.name);
    xhr.send(form);
  });
}

export async function compressAndUploadImage(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<PreparedImage & UploadProgress> {
  onProgress?.(5);
  const prepared = await prepareImageForUpload(file);
  onProgress?.(20);
  const uploaded = await uploadPreparedFile(prepared.file, (percent) => {
    onProgress?.(20 + Math.round(percent * 0.8));
  });
  return { ...prepared, ...uploaded };
}
