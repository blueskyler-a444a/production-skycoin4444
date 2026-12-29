import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');

test('central financial status reports features disabled', () => {
  assert.match(routers, /financialStatus: publicProcedure/);
  assert.match(routers, /transfers: false/);
  assert.match(routers, /staking: false/);
  assert.match(routers, /trading: false/);
  assert.match(routers, /rewards: false/);
  assert.match(routers, /Real-money features/);
});

test('existing fail-closed checks remain', () => {
  assert.match(routers, /isFinancialMasterOverride|ENABLE_FINANCIAL_FEATURES|isWalletEnabled/);
});
