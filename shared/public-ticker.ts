/** Public ticker hygiene: drop QA handles, duplicate events, and internal debug copy. */

export const TEST_HANDLE_RE = /^(qa|test|elu)\d{6,}$/i;

const INTERNAL_DEV_RE =
  /health check lied|laptop clock|ntp fixed|debug the wrong layer|internal (qa|test|dev)|chunkloaderror|failed to fetch dynamically imported module/i;

export function normalizeTickerHandle(handle: string | null | undefined): string {
  return String(handle ?? "")
    .trim()
    .replace(/^@/, "");
}

export function isExampleEmail(value: string | null | undefined): boolean {
  return /@example\.com$/i.test(String(value ?? "").trim());
}

export function isTestTickerHandle(handle: string | null | undefined, email?: string | null): boolean {
  const normalized = normalizeTickerHandle(handle);
  if (!normalized) return false;
  if (TEST_HANDLE_RE.test(normalized)) return true;
  if (isExampleEmail(normalized) || isExampleEmail(email)) return true;
  return false;
}

export function isInternalTickerMessage(text: string | null | undefined): boolean {
  return INTERNAL_DEV_RE.test(String(text ?? ""));
}

export function tickerDedupeKey(parts: Array<string | number | null | undefined>): string {
  return parts
    .map((part) => String(part ?? "").trim().toLowerCase())
    .filter(Boolean)
    .join("|");
}

export function sanitizePublicTickerItems<T>(
  items: T[],
  read: (item: T) => { handle?: string | null; email?: string | null; text?: string | null; dedupe?: string },
): T[] {
  const seen = new Set<string>();
  const kept: T[] = [];
  for (const item of items) {
    const fields = read(item);
    if (isTestTickerHandle(fields.handle, fields.email)) continue;
    if (isInternalTickerMessage(fields.text) || isInternalTickerMessage(fields.handle)) continue;
    const key = fields.dedupe || tickerDedupeKey([fields.handle, fields.text]);
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(item);
  }
  return kept;
}

export function handleFromTickerMessage(message: string | null | undefined): string {
  const text = String(message ?? "").trim();
  const match = text.match(/^@?([A-Za-z0-9._-]+)/);
  return match?.[1] ?? "";
}
