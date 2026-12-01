# Loading Pyodide

## Version
- Current release: **314.0.8** (npm `pyodide@314.0.8`, PyPI `pyodide-py 314.0.8`), Python **3.14.2**, Emscripten 5.0.3.
- Pyodide switched to Python-based version numbers at **314.0.0** (2026-06-09): "Upgraded to Python 3.14.2". Older releases were `0.29.x` (Python 3.13). Old tutorials using `v0.2x` URLs are out of date.

## CDN (pyodide.org › Downloading and deploying)
"Pyodide is available from the JsDelivr CDN." Per-version URLs:
```
https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs    ← ES module (use this)
https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.js
https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide-lock.json
```
- Verified: `.../pyodide/v314.0.8/full/pyodide.js` → 200; without the `v` (`.../pyodide/314.0.8/...`) → 404.
- `full/` is the default build; `debug/` has unminified `pyodide.asm.mjs`.
- The `dev/` channel is redeployed per commit, with no caching. Never use it in production.
- Packages are fetched from the same base URL; set `indexURL` only if self-hosting.

## Basic use (Getting started)
```js
import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";
const pyodide = await loadPyodide();
pyodide.runPython("import sys; sys.version");
await pyodide.runPythonAsync(code);        // when code awaits (e.g. micropip)
pyodide.globals.get("fn")                  // access Python objects from JS
pyodide.pyimport("module")                 // import a module as a JS proxy
```

## Breaking changes in 314.0.0 that affect us (changelog)
- **`pyodide.asm.js` → `pyodide.asm.mjs`** (ES module). "Classic (non-module) workers: No longer supported." → we must use `new Worker(url, { type: "module" })` and `import`, not `importScripts`.
- `ssl` is a stub; `hashlib` no longer provides OpenSSL hashes; `sqlite3` and `lzma` are bundled. None of these matter for NLTK.

## Self-hosting vs CDN
"Any service that hosts static files and that correctly sets the WASM MIME type and CORS headers will work." Netlify could host it, but the full distribution is 200+ MB. **Decision: load from jsDelivr** (browser-cached, nothing to deploy). This still satisfies "no outside servers": no server code runs anywhere; it's a static CDN like Chart.js.

## Sources
- https://pyodide.org/en/stable/usage/quickstart.html
- https://pyodide.org/en/stable/usage/downloading-and-deploying.html
- https://pyodide.org/en/stable/project/changelog.html (314.0.0 section)
- https://github.com/pyodide/pyodide/tree/main/docs/usage
