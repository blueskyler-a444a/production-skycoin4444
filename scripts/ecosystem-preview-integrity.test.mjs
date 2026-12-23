import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const school = readFileSync(new URL('../client/src/pages/SkySchool.tsx', import.meta.url), 'utf8');
const social = readFileSync(new URL('../client/src/pages/SocialFeedV2.tsx', import.meta.url), 'utf8');

test('Sky School does not publish invented course popularity, ratings, rewards, or enrollment claims', () => {
  assert.match(school, /Course cards are curriculum outlines/);
  assert.match(school, /enrollment, lesson delivery, certificates, and token rewards are not connected here yet/i);
  assert.doesNotMatch(school, /students:\s*\d+|rating:\s*[0-9.]+|skyReward|xpReward|180K\+|Blockchain-verified certificates/);
  assert.doesNotMatch(school, /enrollMutation|mutate\(\{courseId:\s*0\}\)|toast\.success\([`\"]Enrolled/);
});

test('Sky School course and learning-path actions navigate to outlines rather than faking enrollment', () => {
  assert.match(school, /View outline/);
  assert.match(school, /Explore first course outline/);
  assert.doesNotMatch(school, /Starting \$\{path\.name\}|toast\.success\(\"Enrolled/);
});

test('Social feed uses persisted content and does not seed fabricated profiles or engagement', () => {
  assert.match(social, /trpc\.feed\.list\.useQuery/);
  assert.match(social, /trpc\.feed\.create\.useMutation/);
  assert.doesNotMatch(social, /Alex Chen|Jordan Smith|Taylor Moon|245000|12450/);
  assert.match(social, /No public posts yet/);
});
