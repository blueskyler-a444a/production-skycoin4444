import type { Express, Request, Response } from "express";

export const PGP_ONLY_AUTH_MESSAGE =
  "Skycoin4444 uses PGP key signed-challenge authentication only.";

export const LEGACY_AUTH_GONE_BODY = {
  error: PGP_ONLY_AUTH_MESSAGE,
  login: "/login",
  method: "pgp-signed-challenge",
} as const;

export const LEGACY_AUTH_GONE_PATHS = [
  "/api/oauth/callback",
  "/api/oauth/login",
  "/api/oauth/authorize",
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/oauth",
  "/api/login",
  "/api/register",
] as const;

function rejectLegacyLogin(_req: Request, res: Response) {
  res.status(410).json(LEGACY_AUTH_GONE_BODY);
}

/** Legacy OAuth and other non-PGP login routes fail closed. Sessions and PGP login stay on their own paths. */
export function registerOAuthRoutes(app: Express) {
  for (const path of LEGACY_AUTH_GONE_PATHS) {
    app.all(path, rejectLegacyLogin);
  }
}
