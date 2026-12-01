# Verified: NLTK + VADER in Pyodide 314.0.8 (run 2026-12-01)

Setup: Node 22.23.5, `npm i pyodide@314.0.8`, packages fetched from `https://cdn.jsdelivr.net/pyodide/v314.0.8/full/`, and an `nltk_data.zip` (4.5 MB) holding `tokenizers/punkt_tab`, `corpora/stopwords`, `sentiment/vader_lexicon`.

```js
import { loadPyodide } from "pyodide";
import { readFileSync } from "fs";
const py = await loadPyodide({ packageBaseUrl: "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/" });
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

## Reproduce
The test script lives in `tests/pyodide/parity.mjs` once QA adds it. Keep the expected numbers above in that test.

## Sources
- https://pyodide.org/en/stable/usage/loading-packages.html
- https://pyodide.org/en/stable/usage/api/js-api.html (`unpackArchive`, `loadPackage`)
- https://github.com/pyodide/pyodide/blob/main/src/js/api.ts (`unpackArchive` accepts `ArrayBuffer | TypedArray`)
