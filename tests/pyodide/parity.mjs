// Parity runner (owner: qa-test-engineer). Usage:
//   node tests/pyodide/parity.mjs <inputs.json> <out.json> [repoRoot]
// Loads Pyodide 314.0.8 + built-in nltk, unpacks site/pyodide/nltk_data.zip, installs
// the files listed in site/py/pipeline/files.json as the `pipeline` package, runs
// analyze() on every input and writes {nltk, python, results:{id: analyze-output}}.
// Python-side json.dumps(allow_nan=False) so a NaN would fail loudly.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const [inputsPath, outPath, rootArg] = process.argv.slice(2);
const ROOT = rootArg ? path.resolve(rootArg) : path.resolve(HERE, "../..");
const SITE = path.join(ROOT, "site");
const BASE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";

const { loadPyodide, version } = await import("pyodide");
const py = await loadPyodide({ packageBaseUrl: BASE, packageCacheDir: path.join(HERE, "node_modules/.cache/pyodide-packages") });
await py.loadPackage("nltk");
py.unpackArchive(new Uint8Array(readFileSync(path.join(SITE, "pyodide/nltk_data.zip"))), "zip", {
  extractDir: "/home/pyodide",
});
py.FS.mkdirTree("/home/pyodide/pipeline");
// the single list of Python files the worker loads, written by pipeline.bundle_pyodide
const FILES = JSON.parse(readFileSync(path.join(SITE, "py/pipeline/files.json"), "utf8"));
if (!Array.isArray(FILES) || !FILES.includes("nltk_features.py")) throw new Error("bad site/py/pipeline/files.json");
for (const f of FILES) {
  py.FS.writeFile(`/home/pyodide/pipeline/${f}`, readFileSync(path.join(SITE, "py/pipeline", f), "utf8"));
}
py.runPython(`
import sys, json, nltk
nltk.data.path.insert(0, "/home/pyodide/nltk_data")
sys.path.insert(0, "/home/pyodide")
from pipeline.nltk_features import analyze
def run(payload):
    items = json.loads(payload)
    out = {i["id"]: analyze(i["text"], i["kind"]) for i in items}
    return json.dumps({"python": sys.version.split()[0], "nltk": nltk.__version__, "results": out},
                      sort_keys=True, ensure_ascii=False, allow_nan=False)
`);
const run = py.globals.get("run");
const result = JSON.parse(run(readFileSync(inputsPath, "utf8")));
result.pyodide = version;
writeFileSync(outPath, JSON.stringify(result));
console.log(`pyodide ${version} python ${result.python} nltk ${result.nltk}: ${Object.keys(result.results).length} texts`);
