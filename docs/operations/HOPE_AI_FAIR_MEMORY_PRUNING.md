# HOPE AI fair bounded memory pruning

Sprint 782 retains the bounded scan limit introduced in Sprint 781 and makes repeated small batches advance through the in-process map.

Previously, every call began at the first map entry. If those entries remained active, repeated low-limit calls could repeatedly inspect the same users and never reach expired entries later in the map. The pruning iterator now persists between calls, advances across batches, and resets after reaching the end.

The new regression test places active entries before an expired entry and verifies that repeated one-entry batches eventually remove the expired record. The store remains process-local and capped at 10,000 users. This is not durable storage, a scheduled cleanup service, or cross-instance coordination.
