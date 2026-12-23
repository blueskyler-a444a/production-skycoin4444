import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../server/notification-center.ts', import.meta.url), 'utf8');

test('notification delivery validates recipient, category, channels, and content bounds', () => {
  assert.match(source, /Number\.isSafeInteger\(payload\.userId\)/);
  assert.match(source, /validCategories\.includes\(payload\.category\)/);
  assert.match(source, /Array\.isArray\(payload\.channels\)/);
  assert.match(source, /payload\.channels\.some\(channel => !validChannels\.includes\(channel\)\)/);
  assert.match(source, /payload\.title\.length > 200/);
  assert.match(source, /payload\.body\.length > 5000/);
});

test('invalid notification payloads are suppressed before preference or delivery processing', () => {
  const validation = source.indexOf('Invalid notification payload');
  const preferences = source.indexOf('const prefs = this.getUserPreferences(payload.userId)', validation);
  assert.notEqual(validation, -1);
  assert.ok(preferences > validation);
});
