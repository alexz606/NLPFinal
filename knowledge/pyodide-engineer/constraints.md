# What Python can't do in Pyodide (pyodide.org › Pyodide Python compatibility)

| Area | Status in Pyodide | Impact on us |
|---|---|---|
| Threading / multiprocessing | "Pyodide does not support threading or multiprocessing, packages that use threading or multiprocessing will not work without a patch to disable it." | Don't use `concurrent.futures`, `multiprocessing`, `joblib` parallelism |
| subprocess | Not available | Never shell out |
| Sockets / synchronous HTTP | No raw sockets; synchronous HTTP is limited | NLTK downloader can't run. Ship data in the zip |
| `ssl` | Stub since 314.0.0; real TLS raises `NotImplementedError` | Irrelevant if we don't download |
| OS user/process APIs | e.g. `os.geteuid` missing (verified) | NLTK 3.10.x fails; use 3.9.4 |
| Filesystem | In-memory, empty at start | Unpack `nltk_data.zip`, write our module |
| Memory | Browser tab limits (WebAssembly 32-bit, ~2–4 GB max) | Fine for one text; input capped at 20,000 characters (client + worker) |
| Compiled packages | Only those built for Emscripten | No spaCy |

## Detecting Pyodide in shared code (FAQ)
```python
import sys
IN_PYODIDE = sys.platform == "emscripten"
```
Use only if truly needed. The shared module should behave the same everywhere.

## Rules for `pipeline/nltk_features.py`
- Imports: stdlib + `nltk` only.
- No I/O except via `nltk.data` resources.
- Deterministic output, JSON-serializable dicts.
- Guard input size: `analyze(text, kind, max_chars=N)` raises `ValueError("Text too long: ...")`; the worker passes `max_chars=20000` and maps messages containing "too long" to the `too_long` code. Empty input raises `ValueError("empty")` → `empty`.
- Enforced by `tests/test_portable_imports.py` (imports) and the parity tests (behavior).

## Sources
- https://pyodide.org/en/stable/usage/wasm-constraints.html
- https://pyodide.org/en/stable/usage/faq.html ("How to detect that code is run with Pyodide?", "Can I use threading/multiprocessing/subprocess?")
- https://pyodide.org/en/stable/project/changelog.html (314.0.0: ssl, hashlib)
