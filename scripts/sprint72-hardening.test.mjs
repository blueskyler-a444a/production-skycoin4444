import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Sprint 72 ships the SkyPulse engine, scheduler, and fail-closed default', () => {
  assert.match(read('server/services/skyPulseEngine.ts'), /openai\/gpt-oss-20b|llama-3.1-8b-instant/);
  assert.match(read('server/services/skyPulseEngine.ts'), /delve/);
  assert.match(read('server/services/skyPulseScheduler.ts'), /jitteredDelayMs/);
  assert.match(read('.env.example'), /ENABLE_SKYPULSE_AUTOPOST=false/);
  assert.match(read('client/src/pages/Admin.tsx'), /skypulse-admin-panel/);
  assert.match(read('client/src/pages/Boards.tsx'), /AI Host/);
  assert.match(read('client/src/pages/Social.tsx'), /AI Host/);
});

test('Sprint 72 leaves founder portraits and About bio copy unchanged', () => {
  const blob = execSync('git hash-object client/src/pages/About.tsx', { encoding: 'utf8' }).trim();
  assert.equal(blob, 'd6ef3cb4a8bdd5a6ec53b362e17c63c1d74c29d7');
  assert.match(read('client/src/pages/About.tsx'), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
});
