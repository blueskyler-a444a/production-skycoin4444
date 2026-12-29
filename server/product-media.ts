import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { isObjectStorageConfigured, storagePut } from "./storage";
import { isAllowedDhgateImageUrl } from "@shared/dhgate-listing";

export const IMAGE_SIZES = [
  { key: "sm", width: 320 },
  { key: "md", width: 640 },
  { key: "lg", width: 1200 },
] as const;

export type ProductImageSet = {
  sku: string;
  sourceListingUrl: string;
  attribution: string;
  images: Array<{
    sourceUrl: string;
    sm: string;
    md: string;
    lg: string;
  }>;
  updatedAt: string;
};

const LOCAL_DIR = path.resolve(process.cwd(), "data", "shop-media");

async function ensureLocalDir() {
  await fs.mkdir(LOCAL_DIR, { recursive: true });
}

export async function writeLocalMedia(relKey: string, data: Buffer) {
  await ensureLocalDir();
  const dest = path.join(LOCAL_DIR, relKey);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.writeFile(dest, data);
  return `/shop-media/${relKey}`;
}

export async function readLocalMedia(relKey: string) {
  const dest = path.join(LOCAL_DIR, relKey);
  if (!dest.startsWith(LOCAL_DIR)) throw new Error("Invalid media key");
  return fs.readFile(dest);
}

export async function storePublicBytes(relKey: string, data: Buffer, contentType: string) {
  if (isObjectStorageConfigured()) {
    const stored = await storagePut(relKey, data, contentType);
    return stored.url;
  }
  return writeLocalMedia(relKey, data);
}

export async function downloadImageBytes(url: string): Promise<Buffer> {
  if (!isAllowedDhgateImageUrl(url) && !url.startsWith("data:image/")) {
    throw new Error("Only DHgate listing image hosts may be downloaded");
  }
  if (url.startsWith("data:image/")) {
    const base64 = url.split(",")[1];
    if (!base64) throw new Error("Invalid data URL");
    return Buffer.from(base64, "base64");
  }
  const response = await fetch(url, {
    headers: { "User-Agent": "Skycoin4444Shop/1.0 (+https://skycoin4444.com; reseller image rehost)" },
    redirect: "follow",
  });
  if (!response.ok) throw new Error(`Image download failed (${response.status})`);
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.startsWith("image/")) throw new Error("URL did not return an image");
  return Buffer.from(await response.arrayBuffer());
}

export async function renderWebpSizes(input: Buffer) {
  const image = sharp(input, { failOn: "none" }).rotate();
  const out: Record<string, Buffer> = {};
  for (const size of IMAGE_SIZES) {
    out[size.key] = await image.clone().resize({ width: size.width, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
  }
  return out;
}

export async function rehostProductImages(input: {
  sku: string;
  sourceListingUrl: string;
  attribution: string;
  imageUrls?: string[];
  uploads?: Buffer[];
}): Promise<ProductImageSet> {
  const buffers: Array<{ sourceUrl: string; bytes: Buffer }> = [];
  for (const url of input.imageUrls ?? []) {
    buffers.push({ sourceUrl: url, bytes: await downloadImageBytes(url) });
  }
  for (const [index, bytes] of (input.uploads ?? []).entries()) {
    buffers.push({ sourceUrl: `admin-upload:${index + 1}`, bytes });
  }
  if (buffers.length === 0) throw new Error("No images to rehost");

  const images: ProductImageSet["images"] = [];
  for (const [index, item] of buffers.entries()) {
    const sizes = await renderWebpSizes(item.bytes);
    const stored: Record<string, string> = {};
    for (const size of IMAGE_SIZES) {
      const key = `shop/products/${input.sku}/${index + 1}-${size.key}.webp`;
      stored[size.key] = await storePublicBytes(key, sizes[size.key], "image/webp");
    }
    images.push({
      sourceUrl: item.sourceUrl,
      sm: stored.sm,
      md: stored.md,
      lg: stored.lg,
    });
  }

  return {
    sku: input.sku,
    sourceListingUrl: input.sourceListingUrl,
    attribution: input.attribution,
    images,
    updatedAt: new Date().toISOString(),
  };
}
