import test from 'node:test';
import assert from 'node:assert/strict';
import { parseEnvText, isPlaceholder, isValidHttpsUrl, isValidMysqlUrl } from './env-utils.mjs';

test('parses exported, quoted, and commented environment values', () => {
  const parsed = parseEnvText([
    '# ignored comment',
    'export NODE_ENV=production # deployment mode',
    'JWT_SECRET="value with spaces # retained" # trailing comment',
    "VITE_APP_ID='app-id'",
    'EMPTY=',
  ].join('\n'));
  assert.deepEqual(parsed, {
    NODE_ENV: 'production',
    JWT_SECRET: 'value with spaces # retained',
    VITE_APP_ID: 'app-id',
    EMPTY: '',
  });
});

test('recognizes placeholders without rejecting ordinary words', () => {
  assert.equal(isPlaceholder('replace-with-secret'), true);
  assert.equal(isPlaceholder('example-value'), true);
  assert.equal(isPlaceholder('a-real-secret-with-example-in-the-middle'), false);
});

test('accepts only absolute HTTPS OAuth URLs', () => {
  assert.equal(isValidHttpsUrl('https://auth.example.test/callback'), true);
  assert.equal(isValidHttpsUrl('http://auth.example.test'), false);
  assert.equal(isValidHttpsUrl('/relative/path'), false);
});

test('rejects invalid MySQL URLs and encoded placeholder passwords safely', () => {
  assert.equal(isValidMysqlUrl('mysql://app:strong-secret@localhost:3306/app'), true);
  assert.equal(isValidMysqlUrl('mysql://app:%70assword@localhost:3306/app'), false);
  assert.equal(isValidMysqlUrl('mysql://app:%E0%A4%A@localhost:3306/app'), false);
  assert.equal(isValidMysqlUrl('postgres://app:strong-secret@localhost/app'), false);
});
