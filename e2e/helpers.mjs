// Shared e2e helpers (owner: qa-test-engineer).
// BASE_URL=http://localhost:8080/ uses an existing server; otherwise a tiny static server of ../site is started.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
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
      if (!file.startsWith(root)) throw new Error("outside root");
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
  const exe = process.env.CHROMIUM_PATH || (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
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

export function siteBuilt() {
  if (process.env.BASE_URL) return null; // external server (deploy preview / dev server)
  const miss = ["index.html", "app.js", "data/index.json"].filter((f) => !existsSync(path.join(SITE, f)));
  return miss.length ? `missing site/{${miss.join(",")}}: frontend (T9) or build not present` : null;
}

export const indexJson = () => JSON.parse(readFileSync(path.join(SITE, "data/index.json"), "utf8"));
export const textJson = (id) => JSON.parse(readFileSync(path.join(SITE, "data/texts", `${id}.json`), "utf8"));
export const evalExists = () => existsSync(path.join(SITE, "data/eval.json"));

/** CPython reference for the live-analysis comparison. */
export function cpythonAnalyze(text, kind) {
  const py = process.env.PYTHON || path.join(ROOT, ".venv/bin/python");
  const code = "import sys,json;from pipeline.nltk_features import analyze;a=json.load(sys.stdin);print(json.dumps(analyze(a['text'],a['kind'])))";
  const r = spawnSync(existsSync(py) ? py : "python3", ["-c", code], {
    cwd: ROOT, input: JSON.stringify({ text, kind }), encoding: "utf8",
    env: { ...process.env, NLTK_DATA: process.env.NLTK_DATA || path.join(ROOT, "nltk_data") },
  });
  if (r.status !== 0) throw new Error(`cpython analyze failed: ${r.stderr}`);
  return JSON.parse(r.stdout);
}
