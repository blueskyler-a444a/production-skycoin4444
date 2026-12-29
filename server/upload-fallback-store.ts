import { sql } from "drizzle-orm";
import { getDb } from "./db";

export type FallbackObject = {
  key: string;
  contentType: string;
  bytes: Buffer;
};

function asBuffer(value: unknown): Buffer | null {
  if (!value) return null;
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof Uint8Array) return Buffer.from(value);
  if (typeof value === "string") return Buffer.from(value, "binary");
  return null;
}

async function ensureUploadedObjectsTable() {
  const db = await getDb();
  if (!db) throw new Error("Database fallback storage is unavailable");
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS uploaded_objects (
      object_key varchar(512) NOT NULL,
      content_type varchar(128) NOT NULL,
      byte_size int NOT NULL,
      bytes longblob NOT NULL,
      created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (object_key)
    )
  `);
  return db;
}

export async function putFallbackObject(key: string, bytes: Buffer, contentType: string): Promise<void> {
  const db = await ensureUploadedObjectsTable();
  await db.execute(sql`
    INSERT INTO uploaded_objects (object_key, content_type, byte_size, bytes)
    VALUES (${key}, ${contentType}, ${bytes.length}, ${bytes})
    ON DUPLICATE KEY UPDATE
      content_type = VALUES(content_type),
      byte_size = VALUES(byte_size),
      bytes = VALUES(bytes)
  `);
}

export async function getFallbackObject(key: string): Promise<FallbackObject | null> {
  const db = await getDb();
  if (!db) return null;
  try {
    const result = await db.execute(sql`
      SELECT object_key, content_type, bytes
      FROM uploaded_objects
      WHERE object_key = ${key}
      LIMIT 1
    `);
    const rows = Array.isArray(result) ? result[0] : result;
    const row = (Array.isArray(rows) ? rows[0] : null) as
      | { object_key?: string; content_type?: string; bytes?: unknown }
      | undefined;
    const bytes = asBuffer(row?.bytes);
    if (!row || !bytes) return null;
    return {
      key: String(row.object_key || key),
      contentType: String(row.content_type || "application/octet-stream"),
      bytes,
    };
  } catch {
    return null;
  }
}

export async function fallbackStorageAvailable(): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  try {
    await ensureUploadedObjectsTable();
    return true;
  } catch {
    return false;
  }
}
