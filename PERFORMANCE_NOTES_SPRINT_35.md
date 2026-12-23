# Performance notes (Sprint 35)

- Added `getCachedOrFetch` helper in caching-layer.ts for short-TTL in-memory caching of frequent reads.
- Existing multi-tier cache config (memory + optional Redis) remains.
- Recommended follow-ups: add indexes on common filter columns, paginate large feeds, and profile slow queries in staging.
- No load testing was performed in this environment.
