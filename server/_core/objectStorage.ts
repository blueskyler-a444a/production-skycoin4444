import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ENV } from "./env";

export type ObjectStorageBackend = "s3" | "forge" | "none";

export type S3StorageConfig = {
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  endpoint?: string;
  forcePathStyle: boolean;
};

function firstEnv(...keys: string[]) {
  for (const key of keys) {
    const value = process.env[key]?.trim();
    if (value) return value;
  }
  return "";
}

export function readS3StorageConfig(): S3StorageConfig | null {
  const bucket = firstEnv("S3_BUCKET", "R2_BUCKET");
  const accessKeyId = firstEnv("S3_ACCESS_KEY_ID", "AWS_ACCESS_KEY_ID", "R2_ACCESS_KEY_ID");
  const secretAccessKey = firstEnv("S3_SECRET_ACCESS_KEY", "AWS_SECRET_ACCESS_KEY", "R2_SECRET_ACCESS_KEY");
  const endpoint = firstEnv("S3_ENDPOINT", "R2_ENDPOINT");
  const region = firstEnv("S3_REGION", "AWS_REGION", "R2_REGION") || (endpoint ? "auto" : "");
  if (!bucket || !accessKeyId || !secretAccessKey || !region) return null;
  const forcePathStyle = process.env.S3_FORCE_PATH_STYLE === "true" || Boolean(endpoint);
  return { bucket, region, accessKeyId, secretAccessKey, endpoint: endpoint || undefined, forcePathStyle };
}

export function s3ConfigIsPartial() {
  const values = [
    firstEnv("S3_BUCKET", "R2_BUCKET"),
    firstEnv("S3_ACCESS_KEY_ID", "AWS_ACCESS_KEY_ID", "R2_ACCESS_KEY_ID"),
    firstEnv("S3_SECRET_ACCESS_KEY", "AWS_SECRET_ACCESS_KEY", "R2_SECRET_ACCESS_KEY"),
    firstEnv("S3_REGION", "AWS_REGION", "R2_REGION"),
    firstEnv("S3_ENDPOINT", "R2_ENDPOINT"),
  ];
  const present = values.filter(Boolean).length;
  return present > 0 && !readS3StorageConfig();
}

export function isForgeConfigured() {
  return Boolean(ENV.forgeApiUrl && ENV.forgeApiKey);
}

export function getObjectStorageBackend(): ObjectStorageBackend {
  if (readS3StorageConfig()) return "s3";
  if (isForgeConfigured()) return "forge";
  return "none";
}

export function isObjectStorageConfigured() {
  return getObjectStorageBackend() !== "none";
}

function createS3Client(config: S3StorageConfig) {
  return new S3Client({
    region: config.region,
    endpoint: config.endpoint,
    forcePathStyle: config.forcePathStyle,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

export async function putS3Object(key: string, body: Buffer, contentType: string) {
  const config = readS3StorageConfig();
  if (!config) throw new Error("S3-compatible storage is not configured");
  const client = createS3Client(config);
  await client.send(new PutObjectCommand({
    Bucket: config.bucket,
    Key: key,
    Body: body,
    ContentType: contentType,
  }));
}

export async function getS3Object(key: string) {
  const config = readS3StorageConfig();
  if (!config) throw new Error("S3-compatible storage is not configured");
  const client = createS3Client(config);
  return client.send(new GetObjectCommand({
    Bucket: config.bucket,
    Key: key,
  }));
}

export async function getS3SignedGetUrl(key: string, expiresIn = 300) {
  const config = readS3StorageConfig();
  if (!config) throw new Error("S3-compatible storage is not configured");
  const client = createS3Client(config);
  return getSignedUrl(client, new GetObjectCommand({
    Bucket: config.bucket,
    Key: key,
  }), { expiresIn });
}
