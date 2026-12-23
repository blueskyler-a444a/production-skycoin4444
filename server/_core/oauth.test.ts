import { describe, expect, it } from "vitest";
import express from "express";
import { createServer } from "node:http";
import { registerOAuthRoutes, PGP_ONLY_AUTH_MESSAGE } from "./oauth";

async function withServer(run: (base: string) => Promise<void>) {
  const app = express();
  registerOAuthRoutes(app);
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("missing listen address");
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
}

describe("legacy OAuth login routes", () => {
  it("fails closed on the OAuth callback", async () => {
    await withServer(async (base) => {
      const response = await fetch(`${base}/api/oauth/callback?code=abc&state=xyz`);
      expect(response.status).toBe(410);
      const body = await response.json();
      expect(body.error).toBe(PGP_ONLY_AUTH_MESSAGE);
      expect(body.login).toBe("/login");
    });
  });

  it("fails closed on other legacy login endpoints", async () => {
    await withServer(async (base) => {
      for (const path of ["/api/oauth/login", "/api/auth/login", "/api/login", "/api/register"]) {
        const response = await fetch(`${base}${path}`, { method: "POST" });
        expect(response.status).toBe(410);
        const body = await response.json();
        expect(body.error).toBe(PGP_ONLY_AUTH_MESSAGE);
      }
    });
  });
});
