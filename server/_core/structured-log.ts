/**
 * Minimal structured logger.
 * Outputs JSON lines and redacts common secret-like fields.
 */
const SECRET_KEYS = /password|secret|token|key|authorization|cookie/i;

function redact(obj: any): any {
  if (obj === null || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(redact);
  const out: any = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = SECRET_KEYS.test(k) ? "[REDACTED]" : redact(v);
  }
  return out;
}

export function log(level: "info" | "warn" | "error", message: string, meta: Record<string, unknown> = {}) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    message,
    ...redact(meta),
  };
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}
