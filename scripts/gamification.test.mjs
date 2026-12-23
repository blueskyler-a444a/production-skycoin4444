import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');

test('non-financial XP award exists and notes no tokens', () => {
  assert.match(routers, /awardNonFinancialXp: protectedProcedure/);
  assert.match(routers, /XP only — no token or financial reward/);
});

test('XP leaderboard exists', () => {
  assert.match(routers, /xpLeaderboard: publicProcedure/);
  assert.match(routers, /ORDER BY xp DESC/);
});
