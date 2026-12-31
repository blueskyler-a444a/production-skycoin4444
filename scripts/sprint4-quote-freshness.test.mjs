import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('TradeQuote exposes optional per-quote freshness and unavailable metadata', () => {
  const types = read('shared/trade-room.ts');
  assert.match(types, /fetchedAt\?: number/);
  assert.match(types, /unavailableReason\?: string \| null/);
});

test('shared quote factory timestamps each quote and explains missing prices', () => {
  const service = read('server/shared-price-service.ts');
  assert.match(service, /fetchedAt: partial\.fetchedAt \?\? Date\.now\(\)/);
  assert.match(service, /unavailableReason: partial\.unavailableReason \?\? \(result\.price == null/);
  assert.match(service, /No valid quote was returned by the provider\./);
});
