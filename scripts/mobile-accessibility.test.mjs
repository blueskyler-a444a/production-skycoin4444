import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const index = readFileSync(new URL('../client/index.html', import.meta.url), 'utf8');
const mobile = readFileSync(new URL('../client/src/hooks/useMobile.tsx', import.meta.url), 'utf8');

test('skip-to-content link exists', () => {
  assert.match(index, /Skip to main content/);
  assert.match(index, /href="#main-content"/);
});

test('mobile breakpoint hook exists', () => {
  assert.match(mobile, /MOBILE_BREAKPOINT = 768/);
  assert.match(mobile, /useIsMobile/);
});
