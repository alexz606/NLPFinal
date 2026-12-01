---
name: browser-portable-python
description: "Writing Python that runs unchanged in CPython at build time and in Pyodide in the browser. Use when editing pipeline/nltk_features.py or anything the Pyodide worker loads."
user-invocable: false
---

# Browser portable python

- Applies to `pipeline/sections.py` and `pipeline/nltk_features.py` (copied to `site/py/pipeline/` by the bundler). Allowed imports: standard library, `nltk`, and `from . import sections`. No spaCy, numpy, regex, pandas, multiprocessing, threads, subprocess or network calls. `tests/test_portable_imports.py` enforces this.
- No file paths outside `nltk.data.path`; take text in, return a JSON-ready dict out.
- Pure functions, no global mutable state beyond cached analyzers/stopword sets. Errors are `ValueError("empty")` and `ValueError("Text too long: ...")` (opt-in `max_chars`); the worker maps them to `empty`/`too_long`.
- Pyodide has no threading/multiprocessing; `os.geteuid` is missing. Don't call OS user or process APIs.
- Test it in both places: `pytest` in CPython plus the Node/Pyodide parity test (`tests/test_parity.py`, `tests/pyodide/parity.mjs`), which also fails if `site/py/` copies are stale.

## Deeper reference
- [`knowledge/pyodide-engineer/constraints.md`](../../../knowledge/pyodide-engineer/constraints.md)
- [`knowledge/nltk-expert/versions-and-pyodide-parity.md`](../../../knowledge/nltk-expert/versions-and-pyodide-parity.md)

## Sources
- https://pyodide.org/en/stable/usage/wasm-constraints.html
