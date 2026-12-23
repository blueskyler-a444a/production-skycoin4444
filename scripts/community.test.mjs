import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const social = readFileSync(new URL('../server/social44-routes.ts', import.meta.url), 'utf8');

test('upcoming events filter exists', () => {
  assert.match(social, /upcomingEvents: publicProcedure/);
  assert.match(social, /startsAt.*NOW/);
});

test('collaborative project creation notes no funding', () => {
  assert.match(social, /createCollaborativeProject: protectedProcedure/);
  assert.match(social, /No funding is attached/);
});
