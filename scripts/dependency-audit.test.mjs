import test from 'node:test';
import assert from 'node:assert/strict';
import { auditDependencyMetadata } from './dependency-audit.mjs';

const pkg = (overrides = {}) => JSON.stringify({
  packageManager: 'pnpm@10.4.1+sha512-pinned',
  dependencies: { openpgp: '^6.2.2' },
  devDependencies: { typescript: '5.9.3' },
  ...overrides,
});
const lock = (entries = `      openpgp:\n        specifier: ^6.2.2\n        version: 6.2.2\n      typescript:\n        specifier: 5.9.3\n        version: 5.9.3\n`) => `lockfileVersion: '9.0'\n\nimporters:\n\n  .:\n${entries}packages:\n`;

test('accepts matching direct dependencies and pinned pnpm metadata', () => {
  assert.deepEqual(auditDependencyMetadata(pkg(), lock()), []);
});

test('reports missing direct dependency importer entries', () => {
  const errors = auditDependencyMetadata(pkg(), lock(`      typescript:\n        specifier: 5.9.3\n        version: 5.9.3\n`));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /dependencies\.openpgp is missing/);
});

test('reports manifest and lockfile range drift', () => {
  const errors = auditDependencyMetadata(pkg(), lock().replace('specifier: ^6.2.2', 'specifier: ^6.1.0'));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /dependencies\.openpgp range mismatch/);
});

test('requires the pinned package manager and lockfile format', () => {
  const errors = auditDependencyMetadata(pkg({ packageManager: 'pnpm@9.0.0' }), lock().replace("lockfileVersion: '9.0'", "lockfileVersion: '6.0'"));
  assert.equal(errors.length, 2);
  assert.match(errors.join(' '), /pnpm@10\.4\.1/);
  assert.match(errors.join(' '), /lockfileVersion 9\.0/);
});
