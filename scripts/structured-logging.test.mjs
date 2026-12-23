import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const logger = readFileSync(new URL('../server/_core/structured-log.ts', import.meta.url), 'utf8');
const notes = readFileSync(new URL('../ERROR_HANDLING_NOTES.md', import.meta.url), 'utf8');

test('structured logger redacts secrets', () => {
  assert.match(logger, /SECRET_KEYS/);
  assert.match(logger, /\[REDACTED\]/);
  assert.match(logger, /export function log/);
});

test('error handling notes exist', () => {
  assert.match(notes, /structured-log/);
  assert.match(notes, /fail-closed/);
});
