---
name: web-workers
description: "Module Web Workers for running Pyodide off the main thread: message protocol, ids, progress events, errors. Use when writing site/worker.mjs or the code that talks to it."
user-invocable: false
---

# Web workers

- Create with `new Worker("/worker.mjs", { type: "module" })`; Pyodide 314 requires module workers.
- Messages are copied (structured clone), not shared. Send plain objects only.
- Protocol: request `{id, type: "analyze", text}`; responses `{id, type: "progress", stage, pct}`, `{id, type: "result", data}`, `{id, type: "error", message}`.
- Start loading Pyodide when the user opens the Analyze view (or on first focus of the textarea), not on page load.
- One worker per page; queue requests; never block the main thread.

## Deeper reference
- [`knowledge/pyodide-engineer/web-worker.md`](../../../knowledge/pyodide-engineer/web-worker.md)
- [`knowledge/frontend-engineer/web-workers.md`](../../../knowledge/frontend-engineer/web-workers.md)

## Sources
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers
- https://pyodide.org/en/stable/usage/webworker.html
