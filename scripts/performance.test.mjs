import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cache = readFileSync(new URL('../server/caching-layer.ts', import.meta.url), 'utf8');

test('lightweight cache helper exists', () => {
  assert.match(cache, /export async function getCachedOrFetch/);
  assert.match(cache, /simpleCache/);
  assert.match(cache, /CacheConfig.enabled/);
});
