import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('shared candle validator checks finite positive OHLC values and non-negative volume', () => {
  const source = read('shared/trade-room.ts');
  assert.match(source, /export function isValidTradeCandle\(candle: TradeCandle\): boolean/);
  assert.match(source, /values\.every\(Number\.isFinite\)/);
  assert.match(source, /candle\.volume < 0/);
  assert.match(source, /candle\.high >= Math\.max\(candle\.open, candle\.close, candle\.low\)/);
  assert.match(source, /candle\.low <= Math\.min\(candle\.open, candle\.close, candle\.high\)/);
});

test('market candle providers reject empty or invalid series before caching', () => {
  const service = read('server/shared-price-service.ts');
  assert.match(service, /\.filter\(isValidTradeCandle\)/);
  assert.match(service, /Coinbase returned no valid candles/);
  assert.match(service, /CoinGecko returned no valid candles/);
  assert.match(service, /FRED returned no valid candles/);
  assert.match(service, /if \(candles\.length === 0\) throw/);
});

test('empty tick responses are not cached as successful chart data', () => {
  const service = read('server/shared-price-service.ts');
  assert.match(service, /if \(ticks\.length > 0\) candleCache\.set/);
  assert.match(service, /cached\.data\.length > 0/);
});
