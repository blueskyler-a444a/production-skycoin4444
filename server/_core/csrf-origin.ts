import type { NextFunction, Request, Response } from "express";
import { isAllowedOrigin, isLocalHostname } from "./canonical-origin";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function requestHostname(req: Request): string {
  const host = (req.headers.host || "").split(",")[0]?.trim().toLowerCase() ?? "";
  return host.replace(/:\d+$/, "");
}

/**
 * Cookie-authenticated mutations must come from an allowed browser origin.
 * SameSite=Lax cookies already block most cross-site POSTs; this rejects
 * forged Origin/Referer values when a browser sends them.
 */
export function csrfOriginGuard(req: Request, res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }
  if (req.path === "/api/stripe/webhook") {
    next();
    return;
  }

  const origin = typeof req.headers.origin === "string" ? req.headers.origin : "";
  if (origin) {
    if (isAllowedOrigin(origin) || isLocalHostname(safeHostname(origin))) {
      next();
      return;
    }
    res.status(403).json({ error: "Cross-site request blocked." });
    return;
  }

  const referer = typeof req.headers.referer === "string" ? req.headers.referer : "";
  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin;
      if (isAllowedOrigin(refererOrigin) || isLocalHostname(new URL(referer).hostname)) {
        next();
        return;
      }
      res.status(403).json({ error: "Cross-site request blocked." });
      return;
    } catch {
      res.status(403).json({ error: "Cross-site request blocked." });
      return;
    }
  }

  if (isLocalHostname(requestHostname(req))) {
    next();
    return;
  }

  // Browser cookie mutations on a public host must present Origin or Referer.
  // SameSite=Lax is not enough for cross-site form posts that omit those headers.
  if (process.env.NODE_ENV === "production") {
    res.status(403).json({ error: "Cross-site request blocked.", code: "FORBIDDEN" });
    return;
  }

  next();
}

function safeHostname(origin: string): string {
  try {
    return new URL(origin).hostname;
  } catch {
    return "";
  }
}
