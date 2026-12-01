# Pyodide in a Web Worker (pyodide.org › Using Pyodide in a web worker)

> "Pyodide requires a module-type worker because `pyodide.asm.mjs` is an ES module. Classic workers using `importScripts()` are not supported."

> "A lot of Python programs do long-running synchronous computations. Running them in the main thread blocks the UI. Using a web worker is advantageous because the Python code runs in a separate thread ... On the other hand ... a worker cannot directly manipulate the DOM."

## As built: `site/worker.mjs` (protocol: `docs/plan.md` §5)
Load sequence, with a `progress` message per stage:
1. `pyodide` 5%: `const { loadPyodide } = await import("https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs")`; `loadPyodide({ packageBaseUrl })`.
2. `nltk` 40%: `await py.loadPackage("nltk")` (built-in 3.9.4 + regex; never micropip).
3. `data` 70%: `fetch(new URL("./pyodide/nltk_data.zip", import.meta.url))` → `py.unpackArchive(buf, "zip", { extractDir: "/home/pyodide" })`.
4. `module` 85-100%: fetch `./py/pipeline/files.json` and each listed `.py`, write to `/home/pyodide/pipeline/`, run the glue: `nltk.data.path.insert(0, "/home/pyodide/nltk_data")`, `sys.path.insert(0, "/home/pyodide")`, `importlib.invalidate_caches()`, `from pipeline.nltk_features import analyze`.
5. `analyze`: `json.dumps({**LIVE_META, "kind": kind, **analyze(text, kind, max_chars=MAX_CHARS), "spacy": None}, sort_keys=True)` in Python, `JSON.parse` in JS, so numbers equal CPython's.

Messages:
- Main → worker: `{id, type: "init"}`, `{id, type: "analyze", text, kind}`. `analyze` implies `init`. One request at a time (queue).
- Worker → main: `progress {stage, pct, message}`, `ready {versions: {pyodide, python, nltk}}`, `result {data}`, `error {code, message}` with codes `wasm_unsupported`, `load_failed`, `empty`, `too_long`, `python_error`.
- All URLs are relative to `import.meta.url`, so the site works under any base path (and the `?data=` fixture mode).

## Client: `site/pyodide-client.js`
Exports `MAX_CHARS = 20000`, `isSupported()`, `warmUp(onProgress?) -> versions`, `analyzeText(text, kind, onProgress?) -> liveResult` (rejects with an `Error` that has `.code`). The worker is created lazily on the first call, one per page: `new Worker(new URL("./worker.mjs", import.meta.url), { type: "module" })`. The Analyze view calls `warmUp()` when it opens.

## Notes from the docs
- Return results as a **JSON string** and `JSON.parse` on the JS side. That avoids PyProxy lifetimes and leaks.
- The official example uses an `id` per message to match responses to requests (`workerApi.mjs`). We keep that pattern.
- Python errors arrive as `PythonError` with the traceback in `.message`. Show a friendly message and log the details.
- Imports of just-written files may need `importlib.invalidate_caches()` (FAQ); the glue calls it.

## Sources
- https://pyodide.org/en/stable/usage/webworker.html
- https://github.com/pyodide/pyodide/blob/main/docs/usage/webworker.md
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers
- https://pyodide.org/en/stable/usage/faq.html ("Why can't I import a file I just wrote to the file system?")
- `site/worker.mjs`, `site/pyodide-client.js`, `docs/plan.md` §5
