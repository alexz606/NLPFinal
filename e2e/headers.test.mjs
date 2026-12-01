// Netlify response headers (netlify.toml). Only meaningful against a real Netlify URL:
//   BASE_URL=https://deploy-preview-N--site.netlify.app/ node --test e2e/headers.test.mjs
// Without BASE_URL the local static server does not apply netlify.toml, so these tests are skipped.
import { test } from "node:test";
import assert from "node:assert/strict";

const BASE = process.env.BASE_URL?.replace(/\/?$/, "/");
const skip = BASE ? false : "BASE_URL not set: the local server does not apply netlify.toml headers";
const head = async (p) => {
  const r = await fetch(new URL(p, BASE));
  assert.equal(r.status, 200, `${p} -> ${r.status}`);
  return r.headers;
};

test("x-content-type-options: nosniff on / and on a data file", { skip }, async () => {
  for (const p of ["", "data/index.json", "app.js"]) assert.equal((await head(p)).get("x-content-type-options"), "nosniff", p || "/");
});

test("/data/* is cached for 300 s", { skip }, async () => {
  const cc = (await head("data/index.json")).get("cache-control") ?? "";
  assert.match(cc, /max-age=300\b/);
});

test("/pyodide/* is cached for a day and is not immutable", { skip }, async () => {
  const cc = (await head("pyodide/nltk_data.zip")).get("cache-control") ?? "";
  assert.match(cc, /max-age=86400\b/);
  assert.doesNotMatch(cc, /immutable/);
});

test("HTML revalidates (Netlify default max-age=0)", { skip }, async () => {
  const cc = (await head("index.html")).get("cache-control") ?? "";
  assert.match(cc, /max-age=0/);
});
