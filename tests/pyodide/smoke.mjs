// Node smoke test for the browser NLTK stack (owner: pyodide-engineer).
//
//   cd tests/pyodide && npm ci && node smoke.mjs            # T7: runtime, data zip, worker protocol
//   node smoke.mjs --analyze                                 # T12: + live result vs CPython analyze()
//
// Needs (from the repo root): python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site
// Packages are fetched from the jsDelivr CDN, so this needs network access.
//
// Part 1 loads Pyodide directly and checks the bundled nltk_data.zip (VADER "I love this." = 0.6369).
// Part 2 runs the REAL site/worker.mjs in a worker_threads thread: a resolve hook maps the
// jsDelivr pyodide.mjs URL to the npm package (same version), and file: fetches read from site/.
// Exit code 0 = all checks passed.

import { Worker } from "node:worker_threads";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const SITE = path.join(ROOT, "site");
const PYODIDE_VERSION = "314.0.8";
const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const ANALYZE = process.argv.includes("--analyze");
// Node-only: Pyodide caches downloaded wheels in packageCacheDir, which otherwise defaults to the
// package base URL taken as a relative path (creating ./https:/cdn.jsdelivr.net/...).
const CACHE_DIR = path.join(HERE, "node_modules", ".cache", "pyodide-packages");

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`);
  if (!ok) failures++;
}

const REBUNDLE = "run (repo root): python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site";
for (const f of ["pyodide/nltk_data.zip", "py/pipeline/files.json", "worker.mjs"]) {
  if (!existsSync(path.join(SITE, f))) {
    console.error(`missing site/${f}: ${REBUNDLE}`);
    process.exit(2);
  }
}
// The shipped .py copies must be byte-identical to pipeline/ (a stale copy would still pass Part 1).
{
  const shippedDir = path.join(SITE, "py/pipeline");
  const listed = JSON.parse(readFileSync(path.join(shippedDir, "files.json"), "utf8"));
  const shipped = readdirSync(shippedDir).filter((f) => f.endsWith(".py"));
  const stale = [...new Set([...listed, ...shipped])].filter((f) => {
    const a = path.join(shippedDir, f), b = path.join(ROOT, "pipeline", f);
    return !existsSync(a) || !existsSync(b) || !readFileSync(a).equals(readFileSync(b));
  });
  if (stale.length) {
    console.error(`site/py/pipeline is stale (${stale.join(", ")}): ${REBUNDLE}`);
    process.exit(2);
  }
  console.log(`site/py/pipeline matches pipeline/ byte for byte: ${listed.join(", ")}`);
}

// ---------- Part 1: Pyodide + nltk + bundled data, directly ----------
{
  const t0 = performance.now();
  const { loadPyodide, version } = await import("pyodide");
  const py = await loadPyodide({ packageBaseUrl: PYODIDE_BASE, packageCacheDir: CACHE_DIR });
  await py.loadPackage("nltk");
  py.unpackArchive(new Uint8Array(readFileSync(path.join(SITE, "pyodide/nltk_data.zip"))), "zip", {
    extractDir: "/home/pyodide",
  });
  const out = JSON.parse(
    py.runPython(`
import json, sys, nltk
nltk.data.path.insert(0, "/home/pyodide/nltk_data")
from nltk.sentiment import SentimentIntensityAnalyzer
from nltk.corpus import stopwords
sia = SentimentIntensityAnalyzer()
json.dumps({
  "python": sys.version.split()[0], "nltk": nltk.__version__,
  "love": sia.polarity_scores("I love this.")["compound"],
  "sents": nltk.sent_tokenize("The acting was not great, but the soundtrack is AMAZING! I loved it. Worst ending ever."),
  "compounds": [sia.polarity_scores(s)["compound"] for s in nltk.sent_tokenize(
      "The acting was not great, but the soundtrack is AMAZING! I loved it. Worst ending ever.")],
  "n_stop": len(stopwords.words("english")),
})`),
  );
  const secs = ((performance.now() - t0) / 1000).toFixed(1);
  console.log(`direct: pyodide ${version}, python ${out.python}, nltk ${out.nltk}, ${secs} s`);
  check("pyodide version", version === PYODIDE_VERSION, version);
  check("nltk is Pyodide built-in 3.9.4", out.nltk === "3.9.4", out.nltk);
  check('VADER "I love this."', out.love === 0.6369, String(out.love));
  check("punkt_tab sentences", out.sents.length === 3, String(out.sents.length));
  check("VADER per sentence", JSON.stringify(out.compounds) === "[0.7539,0.5994,-0.6249]", JSON.stringify(out.compounds));
  check("stopwords english", out.n_stop === 198, String(out.n_stop));
}

// ---------- Part 2: the real site/worker.mjs over the message protocol ----------
const npmPyodide = pathToFileURL(path.join(HERE, "node_modules/pyodide/pyodide.mjs")).href;
// worker.mjs imports the jsDelivr pyodide.mjs; serve the same-version npm build through a wrapper that
// adds the Node-only options (package cache dir; stdout/stderr, since worker threads have no stdout fd).
const wrapper = `
import * as P from ${JSON.stringify(npmPyodide)};
export * from ${JSON.stringify(npmPyodide)};
export const loadPyodide = (opts = {}) => P.loadPyodide({
  packageCacheDir: ${JSON.stringify(CACHE_DIR)},
  stdout: (s) => console.log("[py]", s), stderr: (s) => console.error("[py]", s),
  ...opts });`;
const hooks = `
export async function resolve(specifier, context, next) {
  if (specifier === ${JSON.stringify(PYODIDE_BASE + "pyodide.mjs")})
    return { url: ${JSON.stringify("data:text/javascript," + encodeURIComponent(wrapper))}, shortCircuit: true };
  return next(specifier, context);
}`;
const bootstrap = `
import { parentPort, workerData } from "node:worker_threads";
import { register } from "node:module";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
register("data:text/javascript," + encodeURIComponent(workerData.hooks));
globalThis.self = globalThis;
globalThis.postMessage = (m) => parentPort.postMessage(m);
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const u = new URL(String(url));
  if (u.protocol !== "file:") return realFetch(url, init);
  try { return new Response(await readFile(fileURLToPath(u)), { status: 200 }); }
  catch { return new Response("not found", { status: 404 }); }
};
// Browsers hold messages until the worker script has run; do the same so none are dropped.
const early = [];
let booted = false;
parentPort.on("message", (data) => (booted ? globalThis.onmessage({ data }) : early.push(data)));
await import(workerData.workerUrl);
booted = true;
for (const data of early) globalThis.onmessage({ data });
parentPort.postMessage({ type: "__booted" });
`;

const worker = new Worker(new URL("data:text/javascript," + encodeURIComponent(bootstrap)), {
  workerData: { hooks, workerUrl: pathToFileURL(path.join(SITE, "worker.mjs")).href },
});
const waiting = new Map();
const progressSeen = new Map();
worker.on("message", (m) => {
  if (m.type === "__booted") return;
  if (m.type === "progress") {
    if (!progressSeen.has(m.id)) progressSeen.set(m.id, []);
    progressSeen.get(m.id).push(m.stage);
    return;
  }
  const w = waiting.get(m.id);
  if (w) {
    waiting.delete(m.id);
    w(m);
  } else console.log("unexpected message", m);
});
worker.on("error", (e) => {
  console.error("worker thread error", e);
  process.exit(1);
});
let nextId = 1;
function request(msg) {
  const id = nextId++;
  return new Promise((resolve) => {
    waiting.set(id, resolve);
    worker.postMessage({ id, ...msg });
  });
}

const SAMPLE = "I love this. The plot was not great, but the cast is AMAZING!\n\nWorst ending ever. I wanted my money back.";

const t0 = performance.now();
// Send init and an analyze back to back: the analyze must queue behind init.
const [ready, first] = await Promise.all([request({ type: "init" }), request({ type: "analyze", text: "I love this.", kind: "review" })]);
console.log(`worker: init + first analyze in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
check("init -> ready", ready.type === "ready", JSON.stringify(ready.versions));
check(
  "ready versions",
  ready.versions?.pyodide === PYODIDE_VERSION && ready.versions?.nltk === "3.9.4" && /^3\.14\./.test(ready.versions?.python),
);
const stages = progressSeen.get(ready.id) || [];
check("progress stages", ["pyodide", "nltk", "data", "module"].every((s) => stages.includes(s)), stages.join(","));
check("analyze -> result", first.type === "result", first.type === "error" ? first.message : "");
const firstCompound = first.data?.nltk?.sentiment?.sentences?.[0]?.compound;
check('worker VADER "I love this."', firstCompound === 0.6369, String(firstCompound));
check("live meta", first.data?.id === "live" && first.data?.group === "live" && first.data?.spacy === null && first.data?.kind === "review");

const errCases = [
  ["empty text", { type: "analyze", text: "   ", kind: "speech" }, "empty"],
  ["no words (Python ValueError)", { type: "analyze", text: "123 456 !!!", kind: "speech" }, "empty"],
  ["too long", { type: "analyze", text: "a ".repeat(10001), kind: "speech" }, "too_long"],
  // 20,001 code points, 40,002 UTF-16 units: over the limit either way.
  ["too long (astral)", { type: "analyze", text: "\u{1F600}".repeat(20001), kind: "speech" }, "too_long"],
  ["bad kind", { type: "analyze", text: "Hello there.", kind: "poem" }, "python_error"],
  ["bad type", { type: "nope" }, "python_error"],
];
for (const [name, msg, code] of errCases) {
  const r = await request(msg);
  check(`error: ${name}`, r.type === "error" && r.code === code, `${r.type} ${r.code || ""} ${r.message || ""}`);
}
const again = await request({ type: "init" });
check("second init is instant + ready", again.type === "ready");

// Long parity case: 300+ words, 4 paragraphs, \r\n line endings, contractions, curly quotes,
// accents, emoji, ALL-CAPS and several "but" clauses. Reaches MATTR windowing (>= 50 tokens per
// paragraph and overall), collocations with apply_freq_filter, and the paragraphs rule.
const LONG_PARAS = [
  "I didn\u2019t expect much from this film, but it\u2019s honestly one of the best I\u2019ve seen this year. " +
    "The director\u2019s vision is clear from the first shot, and the opening sequence is \u201cbreathtaking\u201d in every sense. " +
    "We don\u2019t get many movies like this anymore. The lead actress, Zo\u00eb Saldana, is AMAZING, and she can\u2019t put a foot wrong. " +
    "Isn\u2019t it strange that a quiet story about a caf\u00e9 owner in a small town can feel so big? " +
    "The supporting cast is good, but the script is better, and the music ties everything together.",
  "That said, the middle hour drags. It\u2019s not terrible, but it\u2019s slow, and I wouldn\u2019t blame anyone for checking their phone. " +
    "The subplot about the brother\u2019s debts goes nowhere; it\u2019s \u2018interesting\u2019 for ten minutes and then it\u2019s just filler. " +
    "The small town feels real, the small town feels lived in, but the small town also feels a bit too perfect. " +
    "I kept waiting for a twist that never came. Some scenes are WAY too long, and the editing is sloppy in places. " +
    "Still, the dialogue is sharp and the jokes land more often than they don\u2019t \u{1F600}.",
  "The final act is where everything clicks. The confrontation in the rain is tense, moving and beautifully shot, " +
    "and the score swells at exactly the right moment without ever feeling cheap. I won\u2019t spoil the ending, " +
    "but I\u2019ll say that it\u2019s earned. People in my screening were crying, and I\u2019m not ashamed to admit I was too. " +
    "It isn\u2019t a perfect movie, but it\u2019s a generous one, and that\u2019s rarer than it should be.",
  "Overall: go see it on the biggest screen you can find. Don\u2019t read the reviews first, don\u2019t watch the trailer, " +
    "and don\u2019t let the slow middle put you off. The small town, the caf\u00e9 owner and the rain will stay with you " +
    "for days. Highly recommended, even if it\u2019s not flawless. I\u2019d happily watch it again tomorrow night with friends.",
];
const LONG_TEXT = LONG_PARAS.join("\r\n\r\n") + "\r\n";

if (ANALYZE) {
  const LYRICS = "Amazing grace! How sweet the sound\nThat saved a wretch like me!\n\nI once was lost, but now am found\nWas blind, but now I see.";
  const cases = {
    review: [SAMPLE, "review"],
    lyrics: [LYRICS, "lyrics"],
    speech: [SAMPLE.replace("\n\n", " "), "speech"],
    long_speech: [LONG_TEXT, "speech"],
    long_review: [LONG_TEXT, "review"],
  };
  const live = {};
  for (const [name, [text, kind]] of Object.entries(cases)) {
    const r = await request({ type: "analyze", text, kind });
    check(`analyze ${name}`, r.type === "result", r.message || "");
    live[name] = { text, kind, result: r.data };
  }
  const L = live.long_speech.result;
  const nWords = L?.nltk?.counts?.n_words;
  check("long case: 300+ words", nWords >= 300, String(nWords));
  check("long case: 4 paragraph sections", L?.sections?.length === 4 && L.sections.every((s) => s.rule === "paragraphs"),
    String(L?.sections?.length));
  check("long case: CRLF normalized", typeof L?.text === "string" && !L.text.includes("\r"));
  check("long case: MATTR windowed (overall + each section)",
    L?.nltk?.richness?.overall?.mattr_window === 50 && L.nltk.richness.sections.every((s) => s.mattr_window === 50),
    L?.nltk?.richness?.sections?.map((s) => s.n_words).join(","));
  check("long case: collocations found", (L?.nltk?.collocations?.length || 0) > 0, JSON.stringify(L?.nltk?.collocations?.slice?.(0, 3)));
  console.log("live result (review):");
  console.log(JSON.stringify(live.review.result, null, 1).slice(0, 1500) + "\n...");

  // CPython: same glue (LIVE_META + analyze + spacy None), compare exactly; validate schema if present.
  const pyCode = `
import json, sys, os
sys.path.insert(0, ${JSON.stringify(ROOT)})
from pipeline.nltk_features import analyze
live = json.load(sys.stdin)
META = {"schema_version": "1.0.0", "id": "live", "group": "live", "title": "Your text",
        "author": None, "year": None, "label": None, "source": None}
schema_path = os.path.join(${JSON.stringify(ROOT)}, "schema", "text.schema.json")
validator = None
if os.path.exists(schema_path):
    import jsonschema
    schema = json.load(open(schema_path))
    validator = jsonschema.Draft202012Validator(schema)
out = {}
for name, item in live.items():
    kind = item["kind"]
    expected = json.loads(json.dumps({**META, "kind": kind, **analyze(item["text"], kind, max_chars=20000), "spacy": None}))
    same = expected == item["result"]
    errs = None if validator is None else [e.message for e in validator.iter_errors(item["result"])][:3]
    out[name] = {"equal": same, "schema_errors": errs}
# Contract the worker glue relies on (worker.mjs _error_code).
def _msg(text, **kw):
    try:
        analyze(text, "speech", **kw)
    except ValueError as e:
        return str(e)
out["__errors"] = {"empty": _msg("123 456 !!!"), "too_long": _msg("a " * 20, max_chars=10)}
print(json.dumps(out))
`;
  const python = process.env.PYTHON || path.join(ROOT, ".venv/bin/python");
  const res = spawnSync(python, ["-c", pyCode], {
    input: JSON.stringify(live),
    encoding: "utf8",
    env: { ...process.env, NLTK_DATA: process.env.NLTK_DATA || path.join(ROOT, "nltk_data") },
  });
  if (res.status !== 0) {
    check("CPython comparison ran", false, res.stderr.slice(-800));
  } else {
    const { __errors: errs, ...cmp } = JSON.parse(res.stdout);
    for (const [name, c] of Object.entries(cmp)) {
      check(`parity with CPython (${name})`, c.equal);
      if (c.schema_errors === null) console.log(`SKIP  schema (${name}): schema/text.schema.json not present yet`);
      else check(`schema/text.schema.json (${name})`, c.schema_errors.length === 0, c.schema_errors.join("; "));
    }
    check('CPython ValueError("empty") contract', errs.empty === "empty", JSON.stringify(errs.empty));
    check('CPython max_chars message contains "too long"', /too long/i.test(errs.too_long || ""), JSON.stringify(errs.too_long));
  }
}

await worker.terminate();
console.log(failures ? `\n${failures} check(s) FAILED` : "\nall checks passed");
process.exit(failures ? 1 : 0);
