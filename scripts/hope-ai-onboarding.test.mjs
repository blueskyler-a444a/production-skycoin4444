import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../client/src/pages/HopeAI.tsx', import.meta.url), 'utf8');
const router = readFileSync(new URL('../server/phase6-routers.ts', import.meta.url), 'utf8');

test('HOPE AI first-use prompts cover practical starting points', () => {
  for (const phrase of ['Build something', 'Learn a skill', 'Plan my business', 'Create something', 'Think it through']) {
    assert.ok(page.includes(phrase), `missing starter prompt: ${phrase}`);
  }
  assert.match(page, /textareaRef\.current\?\.focus\(\)/);
});

test('HOPE AI reports failures and preserves the failed message for retry', () => {
  assert.match(page, /onError\(error\)/);
  assert.match(page, /setInput\(current => current \|\| failedMessageRef\.current\)/);
  assert.match(page, /role="alert"/);
});

test('HOPE AI chat payloads have server-side size and shape limits', () => {
  assert.match(router, /messageText: z\.string\(\)\.trim\(\)\.min\(1\)\.max\(8000\)/);
  assert.match(router, /conversationHistory: z\.array\([\s\S]*?\)\.max\(10\)\.optional\(\)/);
  assert.match(router, /overrideTone: z\.enum\(/);
  assert.match(router, /signals: z\.object\([\s\S]*?\)\.strict\(\)\.optional\(\)/);
});

test('Gray Area analysis is authenticated and bounded', () => {
  const section = router.slice(router.indexOf('  grayArea:'), router.indexOf('\n});', router.indexOf('  grayArea:')));
  assert.match(section, /grayArea: protectedProcedure/);
  assert.match(section, /text: z\.string\(\)\.trim\(\)\.min\(1\)\.max\(8000\)/);
  assert.match(section, /topicHistory: z\.array\(z\.string\(\)\.max\(80\)\)\.max\(20\)/);
});
