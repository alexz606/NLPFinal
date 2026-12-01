---
name: web-workers
description: "Module Web Workers for running Pyodide off the main thread: message protocol, ids, progress events, errors. Use when writing site/worker.mjs or the code that talks to it."
user-invocable: false
---

# Web workers

- `site/pyodide-client.js` creates `new Worker(new URL("./worker.mjs", import.meta.url), { type: "module" })` lazily on the first `warmUp()`/`analyzeText()`; one worker per page. All URLs relative.
- Client API: `MAX_CHARS = 20000`, `isSupported()`, `warmUp(onProgress?) -> versions`, `analyzeText(text, kind, onProgress?) -> liveResult` (rejects with an `Error` that has `.code`).
- Main → worker: `{id, type: "init"}`, `{id, type: "analyze", text, kind}` (`analyze` implies `init`; one request at a time, queued).
- Worker → main: `{id, type: "progress", stage: "pyodide"|"nltk"|"data"|"module"|"analyze", pct, message}`, `{id, type: "ready", versions}`, `{id, type: "result", data}`, `{id, type: "error", code: "wasm_unsupported"|"load_failed"|"empty"|"too_long"|"python_error", message}`.
- The Analyze view calls `warmUp()` when it opens, so Pyodide loads while the user types; no other view touches the client.
- Messages are structured clones: the worker returns a JSON string from Python and `JSON.parse`s it, so numbers equal CPython's.

## Deeper reference
- [`knowledge/pyodide-engineer/web-worker.md`](../../../knowledge/pyodide-engineer/web-worker.md)
- [`knowledge/frontend-engineer/web-workers.md`](../../../knowledge/frontend-engineer/web-workers.md)

## Sources
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers
- https://pyodide.org/en/stable/usage/webworker.html
