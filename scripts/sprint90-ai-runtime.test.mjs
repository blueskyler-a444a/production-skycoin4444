import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("shared LLM client, admin AI status, and guest HOPE trial are wired", () => {
  const llm = read("server/_core/llm.ts");
  const config = read("server/_core/llm-config.ts");
  const pulse = read("server/services/skyPulseEngine.ts");
  const hope = read("client/src/pages/HopeAI.tsx");
  const companion = read("client/src/components/HopeCompanion.tsx");
  const admin = read("client/src/pages/Admin.tsx");
  const trpc = read("server/_core/trpc.ts");
  const index = read("server/_core/index.ts");
  const about = read("client/src/pages/About.tsx");

  assert.match(config, /BUILT_IN_FORGE_API_KEY/);
  assert.match(config, /GROQ_API_KEY/);
  assert.match(config, /openai\/gpt-oss-20b/);
  assert.match(llm, /resolveLlmConfig/);
  assert.match(llm, /AbortSignal\.timeout/);
  assert.match(pulse, /invokeLLM/);
  assert.match(trpc, /"hopeAI.chat"/);
  assert.match(hope, /guest trial|Guest trial/);
  assert.match(hope, /URLSearchParams/);
  assert.doesNotMatch(companion, /if \(!user \|\| modalOpen\) return null/);
  assert.match(admin, /admin-ai-status/);
  assert.match(index, /\/api\/ai\/status/);
  assert.match(read("server/operator-router.ts"), /aiStatus: adminProcedure/);
  assert.match(read("client/src/lib/navRegistry.ts"), /id: "hope-ai"[\s\S]*showInPrimaryNav: true/);
  assert.doesNotMatch(about, /admin-ai-status/);
});

test("Sprint 90 leaves founder portraits and About bio copy unchanged", () => {
  const blob = execSync("git hash-object client/src/pages/About.tsx", { encoding: "utf8" }).trim();
  assert.equal(blob, "d6ef3cb4a8bdd5a6ec53b362e17c63c1d74c29d7");
  assert.match(read("client/src/pages/About.tsx"), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
});
