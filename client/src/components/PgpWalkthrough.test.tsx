import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import { beforeAll, describe, expect, it } from "vitest";
import { PgpAuthFlow } from "./PgpAuthFlow";
import {
  PGP_CLI_COMMANDS,
  PGP_WALKTHROUGH_TOGGLE,
  PGPONY_URL,
  PgpWalkthrough,
} from "./PgpWalkthrough";

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

function renderWalkthrough() {
  return renderToStaticMarkup(
    createElement(PgpWalkthrough, { step: 1, mode: "login", defaultOpen: true }),
  );
}

function renderAuth(mode: "login" | "register") {
  const path = mode === "login" ? "/login" : "/signup";
  Object.defineProperty(globalThis, "location", {
    configurable: true,
    value: { pathname: path, search: "", href: `http://localhost${path}`, origin: "http://localhost" },
  });
  return renderToStaticMarkup(
    createElement(Router, null, createElement(PgpAuthFlow, { initialMode: mode })),
  );
}

function expectWalkthroughMarkup(html: string) {
  expect(html).toContain(PGP_WALKTHROUGH_TOGGLE);
  expect(html).toContain("Get and paste your public key");
  expect(html).toContain("Decrypt-a-Code, then enter the short code");
  expect(html).toContain("Backup and safety");
  expect(html).toContain("BEGIN PGP PUBLIC KEY BLOCK");
  expect(html).toContain("BEGIN PGP MESSAGE");
  expect(html).toContain("Never paste a private key");
  expect(html).toContain("PGPony");
  expect(html).toContain("PGPony · recommended");
  expect(html).toContain(PGPONY_URL);
  expect(html).toContain("Generate Key Pair");
  expect(html).toContain("Ed25519 + Cv25519");
  expect(html).toContain("Copy armored block");
  expect(html).toContain("Export Private Key");
  expect(html).toContain("Keyring");
  expect(html).toContain("Exchange");
  expect(html).toContain("F-Droid");
  expect(html.indexOf('data-testid="pgp-tool-tab-pgpony"')).toBeGreaterThan(-1);
  expect(html.indexOf('data-testid="pgp-tool-tab-pgpony"')).toBeLessThan(html.indexOf('data-testid="pgp-tool-tab-browser"'));
  expect(html).toContain("In-Browser Quickstart");
  expect(html).toContain("Kleopatra");
  expect(html).toContain("GPG Suite");
  expect(html).toContain("Terminal / CLI");
  expect(html).toContain(PGP_CLI_COMMANDS.generate);
  expect(html).toContain(PGP_CLI_COMMANDS.export);
  expect(html).toContain(PGP_CLI_COMMANDS.clearsignMac);
  expect(html).toContain(PGP_CLI_COMMANDS.clearsignFile);
  expect(html).toContain("No public key found");
  expect(html).toContain("Expired challenge");
  expect(html).toContain("Whitespace or header issues");
  expect(html).toContain("ENABLE_PGP_REGISTRATION=false");
  expect(html).toContain("Generate local test keypair");
}

describe("PGP walkthrough", () => {
  beforeAll(() => {
    if (!("addEventListener" in globalThis)) {
      Object.defineProperty(globalThis, "addEventListener", { value: () => undefined });
      Object.defineProperty(globalThis, "removeEventListener", { value: () => undefined });
    }
  });

  it("renders the synced steps, tool tabs, copyable gpg commands, and troubleshooting", () => {
    expectWalkthroughMarkup(renderWalkthrough());
  });

  it("renders the walkthrough on the /login PGP auth flow", () => {
    const html = renderAuth("login");
    expect(html).toContain("Sign in with a PGP key");
    expect(html).toContain("Decrypt-a-Code");
    expectWalkthroughMarkup(html);
    expect(read("client/src/pages/PgpLogin.tsx")).toContain("LoginHub");
    expect(read("client/src/components/LoginHub.tsx")).toContain("PgpAuthFlow");
    expect(read("client/src/App.tsx")).toContain('path="/login"');
  });

  it("renders the walkthrough on the /signup PGP auth flow", () => {
    const html = renderAuth("register");
    expect(html).toContain("Create a PGP account");
    expectWalkthroughMarkup(html);
    expect(read("client/src/pages/SignUp.tsx")).toContain('initialMode="register"');
    expect(read("client/src/components/LoginHub.tsx")).toContain("PgpAuthFlow");
    expect(read("client/src/App.tsx")).toContain('path="/signup"');
  });
});
