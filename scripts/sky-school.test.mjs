import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const school = readFileSync(new URL('../server/skyschool-gaming-router.ts', import.meta.url), 'utf8');
const quiz = readFileSync(new URL('../shared/school-quiz.ts', import.meta.url), 'utf8');

test('Sky School has quiz submission with score', () => {
  assert.match(school, /submitQuiz: protectedProcedure/);
  assert.match(school, /scoreSkySchoolQuiz/);
  assert.match(quiz, /percent >= 70/);
  assert.match(school, /score/);
});

test('Sky School has learning path summary', () => {
  assert.match(school, /getLearningPath: protectedProcedure/);
  assert.match(school, /avgProgress/);
  assert.match(school, /completed/);
});

test('Progress tracking still exists', () => {
  assert.match(school, /updateProgress: protectedProcedure/);
  assert.match(school, /completed_lessons/);
});
