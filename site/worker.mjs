// NLTK-in-the-browser module worker. Owner: pyodide-engineer. Protocol: docs/plan.md section 5.
// Create with: new Worker(new URL("./worker.mjs", import.meta.url), { type: "module" })
// (Pyodide 314 ships pyodide.asm.mjs: classic workers / importScripts are not supported.)
//
// Main -> worker: {id, type:"init"} | {id, type:"analyze", text, kind}
// Worker -> main: {id, type:"progress", stage, pct, message}
//                 {id, type:"ready", versions:{pyodide, python, nltk}}   (answer to "init")
//                 {id, type:"result", data:<live result>}                (answer to "analyze")
//                 {id, type:"error", code, message}
// Every request gets exactly one terminal message (ready | result | error).
// "analyze" implies "init". Requests run one at a time, in arrival order.

const PYODIDE_VERSION = "314.0.8";
const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
// Length is counted in Unicode code points ([...text].length), the same unit as Python len().
const MAX_CHARS = 20000;
const KINDS = ["speech", "lyrics", "review"];
// The list of shipped modules lives in one place: pipeline/bundle_pyodide.py PY_FILES, which the
// bundler writes to site/py/pipeline/files.json next to the copies.
const HOME = "/home/pyodide";

let pyodideReady = null; // Promise<{py, live, versions}>

function post(msg) {
  self.postMessage(msg);
}

function progress(id, stage, pct, message) {
  post({ id, type: "progress", stage, pct, message });
}

class WorkerError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

async function fetchOk(url, as) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return as === "text" ? res.text() : res.arrayBuffer();
}

const GLUE = `
import json, sys
import nltk
nltk.data.path.insert(0, "${HOME}/nltk_data")
if "${HOME}" not in sys.path:
    sys.path.insert(0, "${HOME}")
import importlib
importlib.invalidate_caches()
from pipeline.nltk_features import analyze as _analyze

LIVE_META = {"schema_version": "1.0.0", "id": "live", "group": "live", "title": "Your text",
             "author": None, "year": None, "label": None, "source": None}

MAX_CHARS = ${MAX_CHARS}

def _error_code(msg):
    # Contract (nltk-expert): analyze() raises ValueError("empty") when there are no alphabetic
    # tokens, ValueError("unknown kind: ...") from sections.split, and a ValueError containing
    # "too long" when max_chars is exceeded.
    if msg == "empty":
        return "empty"
    if msg.startswith("unknown kind"):
        return "python_error"
    if "too long" in msg.lower():
        return "too_long"
    return "python_error"

def _live_json(text, kind):
    try:
        result = {**LIVE_META, "kind": kind, **_analyze(text, kind, max_chars=MAX_CHARS), "spacy": None}
    except ValueError as e:
        msg = str(e)
        return json.dumps({"ok": False, "code": _error_code(msg), "message": msg})
    return json.dumps({"ok": True, "data": result}, sort_keys=True, ensure_ascii=False, allow_nan=False)

def _versions():
    import pyodide
    return json.dumps({"pyodide": pyodide.__version__, "python": sys.version.split()[0],
                       "nltk": nltk.__version__})

# Warm the lazy loaders (Punkt, stopwords, VADER lexicon) so the first analysis is fast
# and missing data fails during init, not during the user's first request. Every kind, with a
# one-block text (equal_chunks rule) and a two-block text (paragraphs / stanzas rule).
for _kind in ("speech", "lyrics", "review"):
    for _text in ("Ready to go. This works well.", "Ready to go.\\nThis works well.\\n\\nIt doesn't hurt. Nice!"):
        _analyze(_text, _kind, max_chars=MAX_CHARS)
`;

async function load(id) {
  if (typeof WebAssembly !== "object") {
    throw new WorkerError("wasm_unsupported", "This browser has no WebAssembly support.");
  }
  try {
    progress(id, "pyodide", 5, "Downloading the Python runtime (Pyodide)");
    const { loadPyodide } = await import(`${PYODIDE_BASE}pyodide.mjs`);
    // packageBaseUrl matters only outside browsers (Node test harness); in a browser it equals the default.
    const py = await loadPyodide({ packageBaseUrl: PYODIDE_BASE });

    progress(id, "nltk", 40, "Loading NLTK");
    await py.loadPackage("nltk"); // Pyodide's built-in nltk 3.9.4 (+ regex); never micropip

    progress(id, "data", 70, "Loading NLTK data (tokenizer, stopwords, VADER lexicon)");
    const zip = await fetchOk(new URL("./pyodide/nltk_data.zip", import.meta.url), "buffer");
    py.unpackArchive(zip, "zip", { extractDir: HOME });

    progress(id, "module", 85, "Loading the analysis code");
    const pyFiles = JSON.parse(await fetchOk(new URL("./py/pipeline/files.json", import.meta.url), "text"));
    const sources = await Promise.all(
      pyFiles.map((f) => fetchOk(new URL(`./py/pipeline/${f}`, import.meta.url), "text")),
    );
    py.FS.mkdirTree(`${HOME}/pipeline`);
    pyFiles.forEach((f, i) => py.FS.writeFile(`${HOME}/pipeline/${f}`, sources[i]));
    py.runPython(GLUE);

    const live = py.globals.get("_live_json");
    const versions = JSON.parse(py.runPython("_versions()"));
    progress(id, "module", 100, "Ready");
    return { py, live, versions };
  } catch (e) {
    if (e instanceof WorkerError) throw e;
    console.error("worker: load failed", e);
    throw new WorkerError("load_failed", `Could not load the in-browser analyzer: ${e && e.message ? e.message : e}`);
  }
}

function ensureLoaded(id) {
  if (!pyodideReady) {
    pyodideReady = load(id);
    // Let a later request retry from scratch (the client also restarts the worker).
    pyodideReady.catch(() => {
      pyodideReady = null;
    });
  }
  return pyodideReady;
}

async function handle(msg) {
  const { id, type } = msg || {};
  try {
    if (type === "init") {
      const { versions } = await ensureLoaded(id);
      post({ id, type: "ready", versions });
      return;
    }
    if (type !== "analyze") {
      throw new WorkerError("python_error", `Unknown request type "${type}"`);
    }
    const { text, kind } = msg;
    if (typeof text !== "string" || text.trim() === "") {
      throw new WorkerError("empty", "Please enter some text to analyze.");
    }
    const nChars = [...text].length; // code points, like Python len()
    if (nChars > MAX_CHARS) {
      throw new WorkerError("too_long", `Text is ${nChars} characters; the limit is ${MAX_CHARS}.`);
    }
    if (!KINDS.includes(kind)) {
      throw new WorkerError("python_error", `Unknown text kind "${kind}"`);
    }
    const { live } = await ensureLoaded(id);
    progress(id, "analyze", 0, "Analyzing your text");
    let out;
    try {
      out = JSON.parse(live(text, kind));
    } catch (e) {
      console.error("worker: python error", e);
      // PythonError.message holds the traceback; the last line is the useful part.
      const lines = String((e && e.message) || e).trim().split("\n");
      throw new WorkerError("python_error", lines[lines.length - 1]);
    }
    if (!out.ok) {
      const message =
        out.code === "empty" ? "The text has no words to analyze."
        : out.code === "too_long" ? `The text is longer than ${MAX_CHARS} characters.`
        : out.message;
      throw new WorkerError(out.code, message);
    }
    progress(id, "analyze", 100, "Done");
    post({ id, type: "result", data: out.data });
  } catch (e) {
    const code = e instanceof WorkerError ? e.code : "python_error";
    post({ id, type: "error", code, message: String((e && e.message) || e) });
  }
}

let queue = Promise.resolve();
self.onmessage = (event) => {
  const msg = event.data;
  queue = queue.then(() => handle(msg));
};
