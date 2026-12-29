const RELOAD_KEY = "skycoin4444.chunkReload";

export function isChunkLoadError(error: unknown): boolean {
  const name = error && typeof error === "object" && "name" in error ? String((error as { name?: unknown }).name ?? "") : "";
  const message = error instanceof Error
    ? error.message
    : error && typeof error === "object" && "message" in error
      ? String((error as { message?: unknown }).message ?? "")
      : String(error ?? "");
  return (
    name === "ChunkLoadError" ||
    /ChunkLoadError/i.test(message) ||
    /Failed to fetch dynamically imported module/i.test(message) ||
    /Loading chunk [\w-]+ failed/i.test(message) ||
    /Importing a module script failed/i.test(message)
  );
}

export function reloadOnceOnChunkError(error: unknown, storage: Pick<Storage, "getItem" | "setItem"> = sessionStorage, reload: () => void = () => window.location.reload()): boolean {
  if (!isChunkLoadError(error)) return false;
  try {
    if (storage.getItem(RELOAD_KEY) === "1") return false;
    storage.setItem(RELOAD_KEY, "1");
  } catch {
    // If storage is blocked, still attempt a single reload for this page lifetime.
  }
  reload();
  return true;
}

export function installChunkReloadHandlers() {
  if (typeof window === "undefined") return;
  window.addEventListener("unhandledrejection", (event) => {
    if (reloadOnceOnChunkError(event.reason)) event.preventDefault();
  });
  window.addEventListener("error", (event) => {
    reloadOnceOnChunkError(event.error ?? event.message);
  });
}
