import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { injectRouteMeta, requestPathname, requestPublicOrigin } from "../../shared/route-meta";
import { robotsTxt, sitemapXml } from "../../shared/seo";
import { injectRuntimeSentryMeta } from "../../shared/sentry";
import { runtimeSentryDsnForHtml } from "./runtime-config";

function distPublicPath() {
  return process.env.NODE_ENV === "development"
    ? path.resolve(import.meta.dirname, "../..", "dist", "public")
    : path.resolve(import.meta.dirname, "public");
}

export function renderIndexHtml(
  distPath = distPublicPath(),
  pathname = "/",
  origin = "https://skycoin4444.com",
): string {
  const htmlPath = path.resolve(distPath, "index.html");
  const html = fs.readFileSync(htmlPath, "utf8");
  return injectRuntimeSentryMeta(injectRouteMeta(html, pathname, origin), runtimeSentryDsnForHtml());
}

export function serveStatic(app: Express) {
  const distPath = distPublicPath();
  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }

  app.get("/robots.txt", (req, res) => {
    res
      .status(200)
      .set({ "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" })
      .send(robotsTxt(requestPublicOrigin(req)));
  });

  app.get("/sitemap.xml", (req, res) => {
    res
      .status(200)
      .set({ "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" })
      .send(sitemapXml(requestPublicOrigin(req)));
  });

  app.use("/assets", express.static(path.join(distPath, "assets"), {
    index: false,
    immutable: true,
    maxAge: "365d",
    setHeaders(res) {
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    },
  }));
  app.use(express.static(distPath, {
    index: false,
    setHeaders(res, filePath) {
      if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        return;
      }
      if (/\.(?:png|jpe?g|webp|svg|ico|woff2?|webmanifest)$/i.test(filePath)) {
        res.setHeader("Cache-Control", "public, max-age=86400");
        return;
      }
      if (filePath.endsWith(`${path.sep}sw.js`) || filePath.endsWith("sw.js") || filePath.endsWith(".html")) {
        res.setHeader("Cache-Control", "no-cache");
      }
    },
  }));

  app.use("*", (req, res) => {
    try {
      res.status(200).set({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }).send(
        renderIndexHtml(distPath, requestPathname(req), requestPublicOrigin(req)),
      );
    } catch {
      res.sendFile(path.resolve(distPath, "index.html"));
    }
  });
}
