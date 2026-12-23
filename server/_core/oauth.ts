import type { Express, Request, Response } from "express";

export const PGP_ONLY_AUTH_MESSAGE =
  "Skycoin4444 uses PGP key signed-challenge authentication only.";

function rejectLegacyLogin(_req: Request, res: Response) {
  res.status(410).json({
    error: PGP_ONLY_AUTH_MESSAGE,
    login: "/login",
    method: "pgp-signed-challenge",
  });
}

/** Legacy OAuth and other non-PGP login routes fail closed. Sessions and PGP login stay on their own paths. */
export function registerOAuthRoutes(app: Express) {
  app.all("/api/oauth/callback", rejectLegacyLogin);
  app.all("/api/oauth/login", rejectLegacyLogin);
  app.all("/api/oauth/authorize", rejectLegacyLogin);
  app.all("/api/auth/login", rejectLegacyLogin);
  app.all("/api/auth/register", rejectLegacyLogin);
  app.all("/api/auth/oauth", rejectLegacyLogin);
  app.all("/api/login", rejectLegacyLogin);
  app.all("/api/register", rejectLegacyLogin);
}
