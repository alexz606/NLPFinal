---
name: pyodide-wasm
description: "Running Python in the browser with Pyodide 314.0.8 (Python 3.14): loading from the CDN, loadPackage vs micropip, unpackArchive, version pinning, limits, Node test harness. Use for any Pyodide or 'Analyze your own speech or lyrics' work."
user-invocable: false
---

# Pyodide wasm

- Pin the version: `https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs` (the version is in the path with a leading `v`).
- `await pyodide.loadPackage("nltk")` loads Pyodide's built-in **nltk 3.9.4** plus `regex`. Never micropip nltk: `nltk==3.10.4` installs but fails at runtime (`os.geteuid` missing).
- NLTK data: `fetch(new URL("./pyodide/nltk_data.zip", import.meta.url))` -> `pyodide.unpackArchive(buf, "zip", { extractDir: "/home/pyodide" })` -> `nltk.data.path.insert(0, "/home/pyodide/nltk_data")`. The worker writes `site/py/pipeline/*.py` (listed in `files.json`) to `/home/pyodide/pipeline/`.
- spaCy is NOT available (no WebAssembly wheels). Live results carry `"spacy": null`.
- Module workers only (Pyodide 314 renamed `pyodide.asm.js` to `pyodide.asm.mjs`).
- Node harness gotchas (verified): pass `packageCacheDir` to `loadPyodide` with a CDN `packageBaseUrl`, or wheels are cached in a relative `./https:/cdn.jsdelivr.net/...` folder; wrap Node `Buffer`s in `Uint8Array` for `unpackArchive`; in a worker thread pass `stdout`/`stderr` callbacks; buffer messages until `import(worker.mjs)` finishes.
- Measured: cold load about 4.7 s in headless Chrome, about 3.2 s in Node; VADER scores identical to CPython.

## Deeper reference
- [`knowledge/pyodide-engineer/loading-pyodide.md`](../../../knowledge/pyodide-engineer/loading-pyodide.md)
- [`knowledge/pyodide-engineer/packages-micropip.md`](../../../knowledge/pyodide-engineer/packages-micropip.md)
- [`knowledge/pyodide-engineer/verified-test.md`](../../../knowledge/pyodide-engineer/verified-test.md)

## Sources
- https://pyodide.org/en/stable/usage/quickstart.html
- https://pyodide.org/en/stable/usage/loading-packages.html
- https://pyodide.org/en/stable/project/changelog.html
