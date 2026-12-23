import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');
const economy = readFileSync(new URL('../server/economic-router.ts', import.meta.url), 'utf8');

test('central financial status reports features disabled', () => {
  assert.match(routers, /financialStatus: publicProcedure/);
  assert.match(routers, /transfers: false/);
  assert.match(routers, /staking: false/);
  assert.match(routers, /trading: false/);
  assert.match(routers, /rewards: false/);
  assert.match(routers, /Real-money transfers/);
});

test('economic simulation is separately available without enabling real-money rails', () => {
  assert.match(routers, /economicSimulation:/);
  assert.match(routers, /ENABLE_ECONOMIC_SIMULATION/);
  assert.match(routers, /realMoneyEnabled: false/);
  assert.match(economy, /const isEconomicSimulationEnabled = \(\) => process\.env\.ENABLE_ECONOMIC_SIMULATION !== "false"/);
  assert.match(economy, /realMoneyEnabled: false/);
  assert.match(economy, /ENABLE_FINANCIAL_FEATURES/);
});

test('new sandbox balances start at zero and reward minting remains gated', () => {
  assert.match(economy, /VALUES \(\$\{userId\}, 0, 0, 0, 0,/);
  assert.match(economy, /if \(process\.env\.ENABLE_FINANCIAL_FEATURES !== "true"\)/);
});

test('real-money fail-closed checks remain', () => {
  assert.match(routers, /transfers: false/);
  assert.match(routers, /staking: false/);
  assert.match(routers, /trading: false/);
  assert.match(routers, /rewards: false/);
});
