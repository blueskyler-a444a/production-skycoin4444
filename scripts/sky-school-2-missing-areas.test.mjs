import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Sky School 2.0 publishes the requested tracks, tutor, trivia link, and certificates', () => {
  const catalog = read('shared/sky-school-2-catalog.ts');
  const school = read('client/src/pages/SkySchool.tsx');
  const lesson = read('client/src/pages/SkySchoolLesson.tsx');
  const quiz = read('client/src/pages/SkySchoolQuiz.tsx');
  const cert = read('client/src/pages/SkySchoolCertificate.tsx');
  assert.match(catalog, /Crypto & Blockchain basics/);
  assert.match(catalog, /Trading & Risk/);
  assert.match(catalog, /AI & Prompting/);
  assert.match(catalog, /Web Dev/);
  assert.match(catalog, /Financial literacy/);
  assert.match(catalog, /CI\/CD, containers, infrastructure as code, and monitoring/);
  assert.match(catalog, /relatedHref: "\/trading"/);
  assert.match(school, /SKY SCHOOL 2.0/);
  assert.match(school, /Five tracks\. Real lessons\. Mastery badges/);
  assert.match(lesson, /HOPE AI Study Tutor/);
  assert.match(quiz, /Trivia Blitz/);
  assert.match(cert, /Download PNG/);
  assert.match(cert, /Download PDF/);
  assert.match(cert, /verify/);
  assert.doesNotMatch(school, /students:\s*\d+|rating:\s*[0-9.]+/);
});

test('missing-area hubs stay honest and wired', () => {
  assert.match(read('client/src/pages/Events.tsx'), /RSVP counts come from stored rows/);
  assert.match(read('client/src/pages/Wallet.tsx'), /SKY444T testnet overview/);
  assert.match(read('client/src/pages/Changelog.tsx'), /merged main history/);
  assert.match(read('client/src/pages/KnowledgeBase.tsx'), /Support contact/);
  assert.match(read('client/src/pages/Notifications.tsx'), /Unified inbox/);
  assert.match(read('client/src/pages/CreatorTools.tsx'), /Link-in-bio/);
  assert.match(read('client/src/pages/Charity.tsx'), /Charity wager history/);
  assert.match(read('client/src/App.tsx'), /path="\/changelog"/);
  assert.match(read('client/src/App.tsx'), /path="\/creator-tools"/);
  assert.match(read('client/src/App.tsx'), /path="\/sky-school\/certificate\/:hash"/);
  assert.match(read('shared/sprint81-trivia.ts'), /schoolTriviaQuestions/);
  assert.doesNotMatch(read('client/src/pages/About.tsx'), /TODO founder|lorem ipsum/i);
});
