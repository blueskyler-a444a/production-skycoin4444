import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { injectRuntimeSentryMeta } from "../../shared/sentry";
import { runtimeSentryDsnForHtml } from "./runtime-config";

function distPublicPath() {
  return process.env.NODE_ENV === "development"
    ? path.resolve(import.meta.dirname, "../..", "dist", "public")
    : path.resolve(import.meta.dirname, "public");
}

export function renderIndexHtml(distPath = distPublicPath()): string {
  const htmlPath = path.resolve(distPath, "index.html");
  const html = fs.readFileSync(htmlPath, "utf8");
  return injectRuntimeSentryMeta(html, runtimeSentryDsnForHtml());
}

export function serveStatic(app: Express) {
  const distPath = distPublicPath();
  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }

  app.use(express.static(distPath, { index: false }));

  app.use("*", (_req, res) => {
    try {
      res.status(200).set({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }).send(renderIndexHtml(distPath));
    } catch {
      res.sendFile(path.resolve(distPath, "index.html"));
    }
  });
}
