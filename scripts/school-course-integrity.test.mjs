import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const course = readFileSync(new URL('../client/src/pages/SchoolCourse.tsx', import.meta.url), 'utf8');
const catalog = readFileSync(new URL('../client/src/pages/SkySchool.tsx', import.meta.url), 'utf8');
const lesson = readFileSync(new URL('../client/src/pages/SchoolLesson.tsx', import.meta.url), 'utf8');
const academyLesson = readFileSync(new URL('../client/src/pages/SkySchoolLesson.tsx', import.meta.url), 'utf8');
const academyCatalog = readFileSync(new URL('../shared/sky-school-catalog.ts', import.meta.url), 'utf8');

test('course detail page contains outline data and clearly discloses unavailable delivery', () => {
  assert.match(course, /COURSE_OUTLINES/);
  assert.match(course, /Curriculum outline/);
  assert.match(course, /recorded lessons, instructors, assessments, certificates, or course progress tracking are currently available/i);
  assert.match(course, /!course \?/);
  assert.doesNotMatch(course, /students:\s*\d+|rating:\s*[0-9.]+|reviews:\s*\d+|instructorBio|price:\s*\d+/);
});

test('course detail page does not offer fake enrollment, reviews, video, rewards, or certificates', () => {
  assert.doesNotMatch(course, /Enroll Now|Enroll Free|30-day money-back|SKY444 rewards|Certificate of completion|Preview:/i);
  assert.doesNotMatch(course, /\b(students|reviews)\.toLocaleString\(\)/);
});

test('lesson route does not simulate content, progress, notes, discussions, or XP', () => {
  assert.match(lesson, /Lesson delivery not enabled/);
  assert.match(lesson, /does not yet have published lesson content, saved notes, discussion, or progress tracking/i);
  assert.doesNotMatch(lesson, /\+50 XP|Earned!|Mark Complete|Save Notes|Add a comment|setCompleted\(true\)/);
});


test('Sky School catalog publishes the five live tracks without invented popularity claims', () => {
  assert.doesNotMatch(catalog, /Your XP|SKY444 Earned|totalSkyEarned|totalXp|students:\s*\d+|rating:\s*[0-9.]+/);
  assert.match(catalog, /Full-Stack Engineering|Five tracks/);
  assert.match(catalog, /skySchoolAcademy\.catalog/);
  assert.match(catalog, /\$0-value|SKY444T_TOKEN\.disclaimer/);
  assert.match(academyCatalog, /Full-Stack Engineering/);
  assert.match(academyCatalog, /DevOps & Cloud Security/);
  assert.match(academyCatalog, /AI Integration/);
  assert.match(academyCatalog, /Cryptography & PGP/);
  assert.match(academyCatalog, /Web3 Testnet Basics/);
  assert.match(academyLesson, /HOPE AI Study Tutor/);
  assert.doesNotMatch(academyCatalog, /lorem ipsum|TODO lesson/i);
});
