import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const db = readFileSync(new URL('../server/db.ts', import.meta.url), 'utf8');
const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');

test('course search exists', () => {
  assert.match(db, /export async function searchCourses/);
  assert.match(routers, /courses: publicProcedure/);
  assert.match(db, /sky_school_courses/);
});

test('existing user and community search remain', () => {
  assert.match(db, /export async function searchUsers/);
  assert.match(db, /export async function searchCommunities/);
});
