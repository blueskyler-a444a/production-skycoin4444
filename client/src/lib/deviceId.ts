const DEVICE_KEY = "sky4444-device-id";

export function getOrCreateDeviceId() {
  if (typeof window === "undefined") return "server-device";
  const existing = window.localStorage.getItem(DEVICE_KEY);
  if (existing && existing.length >= 8) return existing;
  const created = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `dev-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  window.localStorage.setItem(DEVICE_KEY, created);
  return created;
}
