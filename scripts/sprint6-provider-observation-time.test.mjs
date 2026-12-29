import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('TradeQuote distinguishes provider observation time from server cache time', () => {
  const contract = read('shared/trade-room.ts');
  const service = read('server/shared-price-service.ts');
  assert.match(contract, /sourceObservedAt\?: number \| null/);
  assert.match(service, /sourceObservedAt: null/);
  assert.match(service, /export function parseProviderTimestamp/);
  assert.match(service, /Date\.parse\(value\)/);
  assert.match(service, /Number\.isFinite\(timestamp\) \? timestamp : null/);
});

test('supported providers pass through their own observation dates', () => {
  const service = read('server/shared-price-service.ts');
  assert.match(service, /row\.last_updated \?\? row\.quote\?\.USD\?\.last_updated/);
  assert.match(service, /row\.last_updated_at/);
  assert.match(service, /parseProviderTimestamp\(json\.date\)/);
  assert.match(service, /parseProviderTimestamp\(last\[0\]\)/);
  assert.match(service, /FRED observation/);
});
