# Verified: NLTK + VADER in Pyodide 314.0.8 (run 2026-12-01)

Setup (research run): Node 22.23.5, `npm i pyodide@314.0.8`, packages fetched from `https://cdn.jsdelivr.net/pyodide/v314.0.8/full/`, and an all-language `nltk_data.zip` (4.5 MB). The shipped zip is now English-only, about 191 KB, and gives the same results.

```js
import { loadPyodide } from "pyodide";
import { readFileSync } from "fs";
const py = await loadPyodide({ packageBaseUrl: "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/",
                               packageCacheDir: "node_modules/.cache/pyodide-packages" });   // see failure 3
await py.loadPackage("nltk");                                  // → "Loaded nltk, regex"
py.unpackArchive(new Uint8Array(readFileSync("nltk_data.zip")), "zip", { extractDir: "/home/pyodide" });
py.runPython(`
import nltk
nltk.data.path.insert(0, "/home/pyodide/nltk_data")
from nltk.sentiment import SentimentIntensityAnalyzer
...`);
```

## Results
| Check | Result |
|---|---|
| `nltk.__version__` | `3.9.4` (Pyodide built-in) |
| `sent_tokenize("The acting was not great, but the soundtrack is AMAZING! I loved it. Worst ending ever.")` | 3 sentences ✅ |
| VADER compounds | `[0.7539, 0.5994, -0.6249]`, **identical to CPython** (nltk 3.9.4 and 3.10.4) |
| `len(stopwords.words("english"))` | 198 |
| Total time (load Pyodide + nltk + unzip + run) | **~3.7 s** (Node; browsers add download time on first visit) |

## Worker core path (also verified)
Writing a module with `py.FS.writeFile("/home/pyodide/nltk_features.py", src)`, adding `/home/pyodide` to `sys.path`, `py.globals.set("user_text", ...)` and returning `json.dumps(...)` worked:
`"Great cast. Terrible plot!"` → compounds `0.6249`, `-0.5255`.

## Failures we hit (so you don't)
1. `micropip.install("nltk==3.10.4")` installs (pulls `click, joblib, regex, tqdm`), but importing the data fails:
   `AttributeError: module 'os' has no attribute 'geteuid'`. NLTK 3.10's new path sandbox needs a POSIX user id. **Use the built-in 3.9.4.**
2. In Node, `unpackArchive(Buffer)` throws `RuntimeError: Unknown typed array type 'Buffer'`. Wrap it: `new Uint8Array(buffer)`. In the browser, `await (await fetch(url)).arrayBuffer()` is already an `ArrayBuffer`, which is accepted.

3. In Node, `loadPyodide({ packageBaseUrl: "https://..." })` **without `packageCacheDir`** caches wheels in a relative folder `./https:/cdn.jsdelivr.net/...` in the working directory (it got committed once; now `.gitignore`d). Always pass `packageCacheDir` (we use `tests/pyodide/node_modules/.cache/pyodide-packages`).
4. Pyodide inside a Node `worker_threads` worker: the default stdout throws "fd must be of type number"; pass `stdout`/`stderr` callbacks.
5. Running the real `site/worker.mjs` in Node: buffer incoming messages until `await import(worker.mjs)` finishes, or `init`/`analyze` arrive before `self.onmessage` is set and the test hangs silently (browsers queue them for you).
6. `timeout N node x.mjs | head` loses all output when killed; redirect to a file.

## First build timings (2026-12-01)
Cold load: about 4.7 s in headless Chrome (`/usr/bin/google-chrome` via Playwright `executablePath`), about 3.2 s in Node.

## Reproduce
```bash
cd tests/pyodide && npm ci
node smoke.mjs             # versions + VADER 0.6369 for "I love this."; checks site/py/pipeline is not stale
node smoke.mjs --analyze   # live result validates against schema/text.schema.json and equals CPython
```
QA's `tests/pyodide/parity.mjs` (driven by `tests/test_parity.py`) compares `tests/fixtures/parity_inputs.json` across CPython and Pyodide.

## Sources
- https://pyodide.org/en/stable/usage/loading-packages.html
- https://pyodide.org/en/stable/usage/api/js-api.html (`unpackArchive`, `loadPackage`)
- https://github.com/pyodide/pyodide/blob/main/src/js/api.ts (`unpackArchive` accepts `ArrayBuffer | TypedArray`)
