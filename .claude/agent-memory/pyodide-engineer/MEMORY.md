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

## Fix round 2026-12-01 (review by nltk-expert)
- Module list single source: pipeline/bundle_pyodide.py PY_FILES -> site/py/pipeline/files.json; worker.mjs fetches it. (QA's parity.mjs still hardcodes the 3 files.)
- smoke.mjs preamble byte-compares site/py/pipeline/*.py vs pipeline/*.py, exit 2 if stale (verified).
- Length limit = code points ([...text].length) in worker + client, matching Python len(). Worker passes analyze(..., max_chars=20000); Python raises "Text too long: N characters (limit M)" -> worker maps "too long" -> too_long. Error map: =="empty" -> empty, startswith "unknown kind" -> python_error, "too long" -> too_long, else python_error.
- GOTCHA: Python code inside a JS template literal (worker GLUE): write "\\n" for a Python newline escape; "\n" becomes a real newline -> SyntaxError "unterminated string literal" at init (load_failed).
- Long parity case in smoke.mjs (349 words, 4 paragraphs, CRLF, curly quotes, accents, emoji) passes exact equality; collocations e.g. "small town".
- parity.mjs one-off usage: `node tests/pyodide/parity.mjs <inputs.json> <out.json> [repoRoot]`.
- Longest movie_reviews review = 14,957 chars (fits the 20,000 limit).
- nltk 3.9.4 has BigramCollocationFinder.from_documents.
- Run tests with `python -m pytest` (venv), not bare pytest.
