export function formatOptionalNumber(value: number | null | undefined, fallback = "—"): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return value.toLocaleString();
}
