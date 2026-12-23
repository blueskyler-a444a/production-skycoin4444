#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs';

const checks = [];

function check(name, ok, detail) {
  checks.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
}

// Financial features should not be forced on
const pkg = existsSync('package.json') ? readFileSync('package.json', 'utf8') : '';
check('package.json present', existsSync('package.json'));

const index = existsSync('server/_core/index.ts') ? readFileSync('server/_core/index.ts', 'utf8') : '';
check('health endpoint exists', index.includes('/api/health'));
check('health notes financial flag', index.includes('financialFeaturesEnabled'));

const checklist = existsSync('PRODUCTION_CHECKLIST.md') ? readFileSync('PRODUCTION_CHECKLIST.md', 'utf8') : '';
check('production checklist present', checklist.length > 0);
check('checklist requires financial features off', checklist.includes('ENABLE_FINANCIAL_FEATURES=false'));

const routers = existsSync('server/routers.ts') ? readFileSync('server/routers.ts', 'utf8') : '';
check('financialStatus endpoint exists', routers.includes('financialStatus:'));
check('integrationStatus endpoint exists', routers.includes('integrationStatus:'));

const failed = checks.filter(c => !c.ok);
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);
process.exit(failed.length ? 1 : 0);
