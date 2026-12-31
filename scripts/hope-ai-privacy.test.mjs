import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const phase6 = readFileSync(new URL('../server/phase6-routers.ts', import.meta.url), 'utf8');
const hopeAiPage = readFileSync(new URL('../client/src/pages/HopeAI.tsx', import.meta.url), 'utf8');

test('HOPE AI exposes transparency disclosure', () => {
  assert.match(phase6, /disclosure: publicProcedure/);
  assert.match(phase6, /isAI: true/);
  assert.match(phase6, /No private keys or financial credentials/);
});

test('HOPE AI provides privacy control guidance', () => {
  assert.match(phase6, /clearLocalContext: protectedProcedure/);
  assert.match(phase6, /Clear browser storage/);
});

test('HOPE AI conversation history requires session opt-in before reads or writes', () => {
  const page = readFileSync(new URL('../client/src/pages/HopeAI.tsx', import.meta.url), 'utf8');
  assert.match(page, /const \[saveHistoryConsent, setSaveHistoryConsent\] = useState\(false\)/);
  assert.match(page, /enabled: !!user && saveHistoryConsent/);
  assert.match(page, /if \(user && saveHistoryConsent\) saveMessage\.mutate\(\{ consent: true, role: "assistant"/);
  assert.match(page, /if \(saveHistoryConsent\) saveMessage\.mutate\(\{ consent: true, role: "user"/);
  assert.match(page, /Chat saving: Off/);
  assert.match(page, /Chat saving: On/);
});


test('HOPE AI history endpoints validate session identifiers, bound reads, and reject blank messages', () => {
  assert.match(phase6, /const hopeAiSessionIdSchema = z\.string\(\)\.trim\(\)\.min\(18\)\.max\(100\)/);
  assert.match(phase6, /\^session_\[A-Za-z0-9_-\]\{8,90\}\$/);
  assert.match(phase6, /limit: z\.number\(\)\.int\(\)\.min\(1\)\.max\(100\)\.default\(50\)/);
  assert.match(phase6, /content: z\.string\(\)\.trim\(\)\.min\(1\)\.max\(8000\)/);
  assert.match(phase6, /getHopeAIChatHistory\(ctx\.user!\.id, input\.limit, input\.sessionId\)/);
  assert.match(phase6, /saveHopeAIMessage\(\{ userId: ctx\.user!\.id/);
  assert.match(phase6, /clearHopeAIChatHistory\(ctx\.user!\.id, input\.sessionId\)/);
});


test('HOPE AI history reads and writes require an explicit consent assertion', () => {
  assert.match(phase6, /consent: z\.literal\(true\), limit: z\.number\(\)\.int\(\)\.min\(1\)\.max\(100\)/);
  assert.match(phase6, /consent: z\.literal\(true\), role: z\.enum\(\["user", "assistant"\]\)/);
  assert.match(hopeAiPage, /enabled: !!user && saveHistoryConsent/);
  assert.match(hopeAiPage, /saveMessage\.mutate\(\{ consent: true, role: "user"/);
  assert.match(hopeAiPage, /saveMessage\.mutate\(\{ consent: true, role: "assistant"/);
});
