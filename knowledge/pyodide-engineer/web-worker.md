# Pyodide in a Web Worker (pyodide.org › Using Pyodide in a web worker)

> "Pyodide requires a module-type worker because `pyodide.asm.mjs` is an ES module. Classic workers using `importScripts()` are not supported."

> "A lot of Python programs do long-running synchronous computations. Running them in the main thread blocks the UI. Using a web worker is advantageous because the Python code runs in a separate thread ... On the other hand ... a worker cannot directly manipulate the DOM."

## Official pattern (adapted)
```js
// site/worker.mjs
import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";

let ready = (async () => {
  post({ type: "progress", stage: "python", pct: 10 });
  const py = await loadPyodide();
  post({ type: "progress", stage: "nltk", pct: 50 });
  await py.loadPackage("nltk");
  post({ type: "progress", stage: "data", pct: 75 });
  const zip = await (await fetch("/pyodide/nltk_data.zip")).arrayBuffer();
  py.unpackArchive(zip, "zip", { extractDir: "/home/pyodide" });
  const src = await (await fetch("/py/nltk_features.py")).text();
  py.FS.writeFile("/home/pyodide/nltk_features.py", src);
  py.runPython(`import sys, nltk; sys.path.insert(0, "/home/pyodide"); nltk.data.path.insert(0, "/home/pyodide/nltk_data")`);
  post({ type: "progress", stage: "ready", pct: 100 });
  return py;
})();

function post(msg, id = null) { self.postMessage({ id, ...msg }); }

self.onmessage = async ({ data: { id, type, text } }) => {
  if (type !== "analyze") return;
  try {
    const py = await ready;
    py.globals.set("user_text", text);
    const json = py.runPython(`import json, nltk_features; json.dumps(nltk_features.analyze(user_text))`);
    post({ type: "result", data: JSON.parse(json) }, id);
  } catch (e) {
    post({ type: "error", message: String(e.message || e) }, id);
  }
};
```
```js
// main thread
const worker = new Worker("/worker.mjs", { type: "module" });
```

## Notes
- Return results as a **JSON string** and `JSON.parse` on the JS side. That avoids PyProxy lifetimes and leaks.
- The official example uses an `id` per message to match responses to requests (`workerApi.mjs`). Keep that pattern.
- Python errors arrive as `PythonError` with the traceback in `.message`. Show a friendly message and log the details.
- Write `nltk_features.py` into the FS after unpacking; the FAQ notes that imports of just-written files may need `importlib.invalidate_caches()` if the module was imported before.

## Sources
- https://pyodide.org/en/stable/usage/webworker.html
- https://github.com/pyodide/pyodide/blob/main/docs/usage/webworker.md
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers
- https://pyodide.org/en/stable/usage/faq.html ("Why can't I import a file I just wrote to the file system?")
