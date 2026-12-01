---
name: pyodide-wasm
description: "Running Python in the browser with Pyodide 314.0.8 (Python 3.14): loading from the CDN, loadPackage vs micropip, unpackArchive, version pinning, limits. Use for any Pyodide or 'Analyze your own review' work."
user-invocable: false
---

# Pyodide wasm

- Pin the version: `https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs` (the version is in the path with a leading `v`).
- `await pyodide.loadPackage("nltk")` loads Pyodide's built-in **nltk 3.9.4** plus `regex`. Prefer it over `micropip.install("nltk")`: `micropip.install("nltk==3.10.4")` installs, but nltk 3.10.4 fails at runtime (`os.geteuid` missing).
- NLTK data: `fetch("/pyodide/nltk_data.zip")` -> `pyodide.unpackArchive(buffer, "zip", { extractDir: "/home/pyodide" })` -> `nltk.data.path.insert(0, "/home/pyodide/nltk_data")`.
- spaCy is NOT available (no WebAssembly wheels for spacy/thinc/blis/cymem/preshed/murmurhash).
- Pyodide 314 renamed `pyodide.asm.js` to `pyodide.asm.mjs`: classic workers (`importScripts`) are no longer supported. Use a module worker.
- Verified in Node: load + nltk + data + VADER in ~3.7 s; scores identical to CPython.

## Deeper reference
- [`knowledge/pyodide-engineer/loading-pyodide.md`](../../../knowledge/pyodide-engineer/loading-pyodide.md)
- [`knowledge/pyodide-engineer/packages-micropip.md`](../../../knowledge/pyodide-engineer/packages-micropip.md)
- [`knowledge/pyodide-engineer/verified-test.md`](../../../knowledge/pyodide-engineer/verified-test.md)

## Sources
- https://pyodide.org/en/stable/usage/quickstart.html
- https://pyodide.org/en/stable/usage/loading-packages.html
- https://pyodide.org/en/stable/project/changelog.html
