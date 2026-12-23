import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const realtime = readFileSync(new URL('../server/realtime-engine.ts', import.meta.url), 'utf8');
const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');

test('realtime notification categories map to persisted account preferences', () => {
  for (const [category, preference] of [
    ['message', 'notifyMessages'],
    ['mention', 'notifyActivity'],
    ['follow', 'notifyFollows'],
    ['like', 'notifyActivity'],
    ['comment', 'notifyActivity'],
    ['tip', 'notifyTips'],
    ['achievement', 'notifySystem'],
    ['system', 'notifySystem'],
  ]) {
    assert.match(realtime, new RegExp(category + ': "' + preference + '"'));
  }
});

test('unknown categories and preference lookup failures fail closed', () => {
  assert.match(realtime, /if \(!preference\) return null/);
  assert.match(realtime, /catch \{\s*return null;\s*\}/);
  assert.match(realtime, /preferences\[preference\] !== true/);
});

test('bulk delivery counts only accepted notifications and deduplicates recipients', () => {
  assert.match(realtime, /for \(const userId of new Set\(userIds\)\)/);
  assert.match(realtime, /if \(notification\) sent\+\+/);
});

test('account settings expose the activity notification preference', () => {
  assert.match(routers, /notifyActivity: z\.boolean\(\)\.optional\(\)/);
});
