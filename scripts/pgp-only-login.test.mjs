import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const loginConst = read('client/src/const.ts');
const navigation = read('client/src/components/Navigation.tsx');
const signup = read('client/src/pages/SignUp.tsx');
const login = read('client/src/pages/PgpLogin.tsx');
const hub = read('client/src/components/LoginHub.tsx');
const flow = read('client/src/components/PgpAuthFlow.tsx');
const app = read('client/src/App.tsx');
const oauth = read('server/_core/oauth.ts');
const sdk = read('server/_core/sdk.ts');
const pgp = read('server/_core/pgp-auth.ts');
const index = read('server/_core/index.ts');

test('login helper and routed login page expose PGP key login beside email', () => {
  assert.match(loginConst, /LOGIN_PATH = "\/login"/);
  assert.match(loginConst, /getLoginUrl = \(_provider\?: "google" \| "github" \| "email"\) => LOGIN_PATH/);
  assert.doesNotMatch(loginConst, /app-auth|VITE_OAUTH_PORTAL_URL|manus/i);
  assert.match(app, /path="\/login" component=\{PgpLogin\}/);
  assert.match(login, /LoginHub/);
  assert.match(hub, /PgpAuthFlow/);
  assert.match(hub, /EmailAuthFlow/);
  assert.match(flow, /Sign in with a PGP key/);
  assert.match(flow, /\/api\/auth\/pgp\/challenge/);
  assert.match(signup, /LoginHub/);
  assert.doesNotMatch(navigation, /getGoogleLoginUrl|Google SSO|Manus SSO/);
  assert.match(navigation, /href=\{getLoginUrl\(\)\}/);
});

test('legacy OAuth login routes fail closed while PGP auth stays mounted', () => {
  assert.match(oauth, /\/api\/oauth\/callback/);
  assert.match(oauth, /status\(410\)/);
  assert.match(oauth, /PGP key signed-challenge authentication only/);
  assert.doesNotMatch(oauth, /exchangeCodeForToken|createSessionToken/);
  assert.match(index, /registerPgpAuthRoutes/);
  assert.match(pgp, /\/api\/auth\/pgp\/challenge/);
  assert.match(pgp, /\/api\/auth\/pgp\/verify/);
  assert.match(pgp, /\/api\/auth\/pgp\/decrypt\/challenge/);
  assert.match(pgp, /\/api\/auth\/pgp\/decrypt\/verify/);
  assert.match(pgp, /\/api\/auth\/pgp\/logout/);
  assert.match(sdk, /async createSessionToken/);
  assert.match(sdk, /options\.name\?\.trim\(\) \|\| openId/);
  assert.match(sdk, /appId: ENV\.appId/);
});

test('PGP registration remains env-gated and private keys stay on the client', () => {
  assert.match(pgp, /isPgpRegistrationEnabled/);
  assert.match(flow, /never uploaded/);
  assert.match(flow, /BEGIN PGP PRIVATE KEY BLOCK/);
  assert.doesNotMatch(flow, /privateKey: privateKey/);
  assert.match(flow, /Create Instant Browser PGP Key/);
  assert.match(flow, /STEP \{step\} \/ 2|STEP 1 \/ 2|Continue to challenge/);
  assert.match(flow, /PgpWalkthrough/);
  assert.match(read('client/src/components/PgpWalkthrough.tsx'), /New to PGP\? Step-by-step walkthrough/);
  assert.match(read('client/src/components/PgpWalkthrough.tsx'), /useState<ToolTab>\("pgpony"\)/);
  assert.match(read('client/src/components/PgpWalkthrough.tsx'), /Copy armored block/);
  assert.match(read('client/src/components/PgpWalkthrough.tsx'), /Export Private Key/);
});
