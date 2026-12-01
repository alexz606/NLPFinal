# Poppy (pyodide-engineer) memory

## Verified 2026-12-01 (T7/T12)
- Trimmed nltk_data.zip (punkt_tab/english, stopwords/english, vader_lexicon.zip; no READMEs) = 191 KB, works in CPython and Pyodide. Deterministic via ZipInfo(date 1980-01-01, create_system=3, attr 0o100644, deflate 9, sorted).
- Node harness can run the REAL site/worker.mjs: worker_threads + `module.register` resolve hook mapping the jsDelivr pyodide.mjs URL to a data: wrapper around npm pyodide; shim self/postMessage/fetch(file:).
- Gotcha: in that harness, BUFFER messages until `await import(worker.mjs)` finishes; otherwise init/analyze arrive before self.onmessage is set and the test hangs silently (browsers queue them for you).
- Gotcha: in Node, loadPyodide({packageBaseUrl: "https://..."}) without packageCacheDir caches wheels into ./https:/cdn.jsdelivr.net/... (relative path). Always pass packageCacheDir (we use tests/pyodide/node_modules/.cache/pyodide-packages).
- Gotcha: Pyodide inside a Node worker thread: default stdout throws "fd must be of type number"; pass stdout/stderr callbacks.
- Gotcha: `timeout N node x.mjs | head` loses all output when killed; redirect to a file.
- Headless Chrome is at /usr/bin/google-chrome; drive it with e2e/node_modules playwright (executablePath). Cold load in Chrome: 4.7 s; Node: ~3.2 s.
- `pyodide.__version__` works in Python for the ready versions.
