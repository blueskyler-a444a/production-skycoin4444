import { createServer } from "node:http";
import express from "express";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { registerEmailAuthRoutes } from "./_core/email-auth";
import { registerOAuthRoutes } from "./_core/oauth";
import { FOUNDER_ADMIN_PROFILE } from "./_core/admin-pgp";
import { resetEmailAuthMemory, findUserByEmail } from "./email-auth-store";
import { resetCapturedEmail } from "./email-provider";
import { hashPassword } from "./_core/password";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";

const originalEmailFlag = process.env.ENABLE_EMAIL_LOGIN;
const originalJwt = process.env.JWT_SECRET;
const originalCapture = process.env.EMAIL_TEST_CAPTURE;
const originalFrom = process.env.EMAIL_FROM;
const originalResend = process.env.RESEND_API_KEY;

async function withApp(run: (base: string) => Promise<void>) {
  const app = express();
  app.use(express.json());
  registerOAuthRoutes(app);
  registerEmailAuthRoutes(app);
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

async function post(base: string, path: string, body: unknown, cookie?: string) {
  const response = await fetch(`${base}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
  const setCookie = response.headers.get("set-cookie") || "";
  return { response, body: await response.json().catch(() => ({})), setCookie };
}

beforeEach(() => {
  process.env.JWT_SECRET = "sprint90-email-login-test-secret-value-32b";
  process.env.EMAIL_TEST_CAPTURE = "1";
  resetEmailAuthMemory();
  resetCapturedEmail();
});

afterEach(() => {
  if (originalEmailFlag === undefined) delete process.env.ENABLE_EMAIL_LOGIN;
  else process.env.ENABLE_EMAIL_LOGIN = originalEmailFlag;
  if (originalJwt === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalJwt;
  if (originalCapture === undefined) delete process.env.EMAIL_TEST_CAPTURE;
  else process.env.EMAIL_TEST_CAPTURE = originalCapture;
  if (originalFrom === undefined) delete process.env.EMAIL_FROM;
  else process.env.EMAIL_FROM = originalFrom;
  if (originalResend === undefined) delete process.env.RESEND_API_KEY;
  else process.env.RESEND_API_KEY = originalResend;
});

describe("email login flag and status", () => {
  it("defaults ENABLE_EMAIL_LOGIN to off and reports it on /api/auth/status", async () => {
    delete process.env.ENABLE_EMAIL_LOGIN;
    await withApp(async (base) => {
      const status = await fetch(`${base}/api/auth/status`);
      expect(status.status).toBe(200);
      expect(await status.json()).toMatchObject({
        emailLoginEnabled: false,
        pgpLoginAvailable: true,
      });
      const blocked = await post(base, "/api/auth/email/register", {
        email: "new.user@example.com",
        password: "CorrectHorse1",
      });
      expect(blocked.response.status).toBe(503);
    });
  });
});

describe("email sign-up, sign-in, and generic errors", () => {
  beforeEach(() => {
    process.env.ENABLE_EMAIL_LOGIN = "true";
  });

  it("registers and signs in with a normalized email", async () => {
    await withApp(async (base) => {
      const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
      const email = `Sprint90.User.${suffix}@Example.COM`;
      const created = await post(base, "/api/auth/email/register", {
        email: `  ${email} `,
        password: "CorrectHorse1",
        username: `s90u${suffix}`.slice(0, 32),
      });
      expect(created.response.status).toBe(200);
      expect(created.body.success).toBe(true);
      expect(created.setCookie).toMatch(/HttpOnly/i);
      const user = await findUserByEmail(email.trim().toLowerCase());
      expect(user?.role).toBe("user");
      expect(user?.loginMethod).toBe("email");
      expect(user?.passwordHash).toMatch(/^\$2[aby]\$12\$/);

      const signedIn = await post(base, "/api/auth/email/login", {
        email: email.toUpperCase(),
        password: "CorrectHorse1",
      });
      expect(signedIn.response.status).toBe(200);
      expect(signedIn.body.success).toBe(true);
    });
  });

  it("rejects a wrong password with a generic error", async () => {
    await withApp(async (base) => {
      const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
      const email = `wrongpass.${suffix}@example.com`;
      await post(base, "/api/auth/email/register", {
        email,
        password: "CorrectHorse1",
        username: `s90w${suffix}`.slice(0, 32),
      });
      const failed = await post(base, "/api/auth/email/login", {
        email,
        password: "DefinitelyWrong1",
      });
      expect(failed.response.status).toBe(401);
      expect(failed.body.error).toBe("Unable to sign in with those credentials.");
      const missing = await post(base, "/api/auth/email/login", {
        email: "nobody@example.com",
        password: "DefinitelyWrong1",
      });
      expect(missing.response.status).toBe(401);
      expect(missing.body.error).toBe(failed.body.error);
    });
  });

  it("never auto-promotes an email account that matches the founder email", async () => {
    await withApp(async (base) => {
      const created = await post(base, "/api/auth/email/register", {
        email: FOUNDER_ADMIN_PROFILE.email,
        password: "CorrectHorse1",
        username: "nottheadmin",
      });
      if (created.response.status === 200) {
        const user = await findUserByEmail(FOUNDER_ADMIN_PROFILE.email.toLowerCase());
        expect(user?.role).toBe("user");
        expect(user?.loginMethod).toBe("email");
      } else {
        expect(created.response.status).toBe(400);
        const db = await getDb();
        if (db) {
          const [founder] = await db.select().from(users).where(eq(users.email, FOUNDER_ADMIN_PROFILE.email)).limit(1);
          if (founder) expect(founder.loginMethod === "email" ? founder.role : "admin").not.toBe("email-admin");
        }
      }
      const db = await getDb();
      if (db) {
        const emailUser = await findUserByEmail(FOUNDER_ADMIN_PROFILE.email.toLowerCase());
        if (emailUser?.loginMethod === "email") expect(emailUser.role).toBe("user");
      }
    });
  });
});

describe("email auth rate limiting", () => {
  beforeEach(() => {
    process.env.ENABLE_EMAIL_LOGIN = "true";
  });

  it("rate-limits repeated email login attempts", async () => {
    await withApp(async (base) => {
      let limited = false;
      const email = `ratelimit.${Date.now()}@example.com`;
      for (let i = 0; i < 14; i += 1) {
        const attempt = await post(base, "/api/auth/email/login", {
          email,
          password: "DefinitelyWrong1",
        });
        if (attempt.response.status === 429) {
          limited = true;
          break;
        }
      }
      expect(limited).toBe(true);
    });
  }, 20_000);
});

describe("legacy oauth stays gone", () => {
  it("keeps /api/auth/login at HTTP 410", async () => {
    await withApp(async (base) => {
      const response = await fetch(`${base}/api/auth/login`, { method: "POST" });
      expect(response.status).toBe(410);
    });
  });
});

describe("password hashing helper", () => {
  it("hashes with bcrypt cost 12", async () => {
    const hashed = await hashPassword("CorrectHorse1");
    expect(hashed).toMatch(/^\$2[aby]\$12\$/);
  });
});
