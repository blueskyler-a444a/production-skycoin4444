import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('2-step PGP UX is wired on login and signup', () => {
  const flow = read('client/src/components/PgpAuthFlow.tsx');
  const app = read('client/src/App.tsx');
  assert.match(app, /path="\/login" component=\{PgpLogin\}/);
  assert.match(app, /path="\/signup" component=\{SignUp\}/);
  assert.match(flow, /pgp-step-1/);
  assert.match(flow, /pgp-step-2/);
  assert.match(flow, /Create Instant Browser PGP Key/);
  assert.match(flow, /\/api\/auth\/pgp\/preview/);
  assert.match(flow, /Decrypt-a-Code/);
  assert.match(flow, /1-Tap Copy Encrypted Message/);
  assert.match(read('server/_core/pgp-auth.ts'), /\/api\/auth\/pgp\/preview/);
  assert.match(read('server/_core/oauth.ts'), /status\(410\)/);
});

test('cyber-noir theme tokens are applied without touching about portraits', () => {
  const css = read('client/src/styles/cyber-noir.css');
  const index = read('client/src/index.css');
  const about = read('client/src/pages/About.tsx');
  assert.match(css, /#07090d/);
  assert.match(css, /#00ff9d/);
  assert.match(css, /#f59e0b/);
  assert.match(index, /#00ff9d/);
  assert.match(about, /LOCAL_MEDIA\.founderPortrait/);
  assert.match(about, /Skyler Blue smiling in glasses/);
});

test('imageboards are routed, seeded, and moderated', () => {
  const app = read('client/src/App.tsx');
  const boards = read('client/src/pages/Boards.tsx');
  const social = read('client/src/pages/Social.tsx');
  const nav = read('client/src/components/Navigation.tsx');
  const sql = read('drizzle/0018_imageboards.sql');
  const journal = read('drizzle/meta/_journal.json');
  assert.match(app, /path="\/boards"/);
  assert.match(social, /href="\/boards"/);
  assert.match(read('client/src/lib/navRegistry.ts'), /path: "\/boards"/);
  assert.match(nav, /navRegistry/);
  assert.match(boards, /greentext|startsWith\(">"\)/);
  assert.match(boards, />>/);
  assert.match(boards, /Report/);
  assert.match(sql, /\/dev\//);
  assert.match(sql, /\/ai\//);
  assert.match(sql, /\/crypto\//);
  assert.match(sql, /\/gaming\//);
  assert.match(sql, /\/charity\//);
  assert.match(sql, /\/general\//);
  assert.match(sql, /--> statement-breakpoint/);
  assert.match(journal, /0018_imageboards/);
  assert.equal(existsSync(new URL('../client/src/pages/About.tsx', import.meta.url)), true);
});
