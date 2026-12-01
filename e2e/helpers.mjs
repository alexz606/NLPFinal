// Shared e2e helpers (owner: qa-test-engineer).
// BASE_URL=http://localhost:8080/ uses an existing server; otherwise a tiny static server of ../site is started.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, "..");
export const SITE = path.join(ROOT, "site");
export const OFFLINE = process.env.OFFLINE === "1";
export const CDN_SKIP = OFFLINE ? "OFFLINE=1: needs the jsDelivr CDN (Pyodide / Chart.js)" : false;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".zip": "application/zip", ".py": "text/plain; charset=utf-8",
};

export async function startServer(root = SITE) {
  if (process.env.BASE_URL) return { base: process.env.BASE_URL.replace(/\/?$/, "/"), close: async () => {} };
  const server = createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (p.endsWith("/")) p += "index.html";
      const file = path.join(root, path.normalize(p));
      if (path.relative(root, file).startsWith("..")) throw new Error("outside root");
      if (!(await stat(file)).isFile()) throw new Error("not a file");
      res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
      res.end(await readFile(file));
    } catch {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("not found");
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { base: `http://127.0.0.1:${server.address().port}/`, close: () => new Promise((r) => server.close(r)) };
}

export async function launch() {
  const exe = process.env.CHROMIUM_PATH || undefined; // unset: Playwright's own browser; set CHROMIUM_PATH for a preinstalled one
  return chromium.launch({ headless: true, executablePath: exe, args: ["--no-sandbox"] });
}

/** New page that records console errors, page errors and every requested URL. */
export async function newPage(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const log = { errors: [], requests: [] };
  page.on("console", (m) => m.type() === "error" && log.errors.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => log.errors.push(`pageerror: ${e.message}`));
  page.on("request", (r) => log.requests.push(r.url()));
  page.base = base;
  page.log = log;
  return page;
}

export const route = (base, hash) => `${base}#${hash}`;
export const tid = (page, id) => page.getByTestId(id);

export const REQUIRED_FILES = ["index.html", "app.js", "worker.mjs", "data/index.json", "data/eval.json",
  "pyodide/nltk_data.zip", "py/pipeline/nltk_features.py"];

export function siteBuilt() {
  if (process.env.BASE_URL) return null; // external server (deploy preview): checked over HTTP by checkRemote()
  const miss = REQUIRED_FILES.filter((f) => !existsSync(path.join(SITE, f)));
  return miss.length ? `missing site/{${miss.join(",")}}: frontend or build not present (run the build and pipeline.bundle_pyodide)` : null;
}

/** Under BASE_URL: every required file must answer 200 on the URL under test. Returns an error string or null. */
export async function checkRemote(base) {
  if (!process.env.BASE_URL) return null;
  const miss = [];
  for (const f of REQUIRED_FILES) {
    try {
      const r = await fetch(new URL(f, base), { method: "GET" });
      if (r.status !== 200) miss.push(`${f} (${r.status})`);
    } catch (e) {
      miss.push(`${f} (${e.message})`);
    }
  }
  return miss.length ? `${base} is missing: ${miss.join(", ")}` : null;
}

/** JSON from the URL under test (BASE_URL) or from site/ on disk. */
export async function getJson(rel) {
  if (process.env.BASE_URL) {
    const base = process.env.BASE_URL.replace(/\/?$/, "/");
    const r = await fetch(new URL(rel, base));
    if (!r.ok) throw new Error(`GET ${rel} -> ${r.status}`);
    return r.json();
  }
  return JSON.parse(readFileSync(path.join(SITE, rel), "utf8"));
}
export const indexJson = () => getJson("data/index.json");
export const textJson = (id) => getJson(`data/texts/${id}.json`);
export const evalJson = () => getJson("data/eval.json");
export const evalExists = async () => {
  try { await evalJson(); return true; } catch { return false; }
};

/** Committed CPython reference for the live-analysis test (tests/fixtures/live_expected.json). No Python needed. */
export const liveExpected = () => JSON.parse(readFileSync(path.join(ROOT, "tests/fixtures/live_expected.json"), "utf8"));
