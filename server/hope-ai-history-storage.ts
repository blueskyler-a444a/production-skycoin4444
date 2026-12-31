/**
 * Privacy-sensitive conversation history must never report a successful read,
 * write, or deletion when durable storage is unavailable.
 */
export function requireHopeAIHistoryDatabase<T>(database: T | null | undefined): T {
  if (database == null) {
    throw new Error("HOPE AI conversation history is temporarily unavailable; no changes were made.");
  }
  return database;
}
