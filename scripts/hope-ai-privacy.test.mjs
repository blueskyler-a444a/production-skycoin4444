import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const phase6 = readFileSync(new URL('../server/phase6-routers.ts', import.meta.url), 'utf8');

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
  assert.match(page, /if \(user && saveHistoryConsent\) saveMessage\.mutate\(\{ role: "assistant"/);
  assert.match(page, /if \(saveHistoryConsent\) saveMessage\.mutate\(\{ role: "user"/);
  assert.match(page, /Chat saving: Off/);
  assert.match(page, /Chat saving: On/);
});
