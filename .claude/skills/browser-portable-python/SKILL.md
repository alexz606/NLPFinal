---
name: browser-portable-python
description: "Writing Python that runs unchanged in CPython at build time and in Pyodide in the browser. Use when editing pipeline/nltk_features.py or anything the Pyodide worker loads."
user-invocable: false
---

# Browser portable python

- Allowed imports: Python standard library and `nltk` only. No spaCy, numpy, pandas, multiprocessing, threads, subprocess or network calls.
- No file paths outside `nltk.data.path`; take text in, return a JSON-ready dict out.
- Pure functions, no global mutable state beyond a cached `SentimentIntensityAnalyzer`.
- Pyodide has no threading/multiprocessing; `os.geteuid` is missing. Don't call OS user or process APIs.
- Test it in both places: `pytest` in CPython plus the Node/Pyodide parity test.

## Deeper reference
- [`knowledge/pyodide-engineer/constraints.md`](../../../knowledge/pyodide-engineer/constraints.md)
- [`knowledge/nltk-expert/versions-and-pyodide-parity.md`](../../../knowledge/nltk-expert/versions-and-pyodide-parity.md)

## Sources
- https://pyodide.org/en/stable/usage/wasm-constraints.html
