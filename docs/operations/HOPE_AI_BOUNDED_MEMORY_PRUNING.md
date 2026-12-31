# HOPE AI bounded conversation-memory pruning

Sprint 781 adds an optional scan limit to `pruneExpiredConversationMemory`.

- The default remains a full sweep of the in-process store, whose maximum size is 10,000 users.
- Callers may pass a positive safe-integer scan limit to cap synchronous work in one invocation.
- Limits are clamped to the store's hard maximum; invalid limits return zero without changing the store.
- The function returns the number of expired entries removed, not the number scanned.
- Repeated calls can continue cleanup in bounded batches. The store is process-local; this does not provide durable or cross-instance retention.

The tests cover active-entry preservation, bounded repeated sweeps, invalid limits, and future-dated timestamps. No scheduler, database migration, production setting, or deployment is introduced.
