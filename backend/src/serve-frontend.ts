import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { type Express } from "express";

// In production the API also serves the built SPA, so the browser talks to one
// origin: Better Auth's session cookie stays first-party and the frontend's
// relative `/api/*` calls need no CORS or base URL. In dev Vite serves the
// frontend and proxies here, so this stays off even if a stale dist/ exists.
const defaultDistDir = fileURLToPath(
  new URL("../../frontend/dist", import.meta.url),
);

export function serveFrontend(app: Express): void {
  if (process.env.NODE_ENV !== "production") return;

  const distDir = process.env.FRONTEND_DIST_DIR?.trim() || defaultDistDir;
  const indexHtml = path.join(distDir, "index.html");
  if (!existsSync(indexHtml)) {
    console.warn(`No frontend build at ${distDir} — serving the API only`);
    return;
  }

  // Vite fingerprints everything under assets/, so it can be cached forever.
  app.use(
    "/assets",
    express.static(path.join(distDir, "assets"), { immutable: true, maxAge: "1y" }),
  );
  app.use(express.static(distDir, { index: false, maxAge: 0 }));

  // Client-side routes (/tickets/12, /users…) all render the SPA shell. An
  // unknown /api path must still 404 as an API error, not return HTML, and a
  // missing asset (an old tab after a deploy) must 404 rather than hand the
  // browser an HTML page where it expected a script.
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    if (/^\/(api|assets)(\/|$)/.test(req.path)) return next();
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(indexHtml);
  });
}
