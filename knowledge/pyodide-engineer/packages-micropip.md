# Packages: `loadPackage` vs `micropip` (pyodide.org › Loading packages)

> "Only the Python standard library is available after importing Pyodide."

| Method | What it loads | Notes |
|---|---|---|
| `pyodide.loadPackage("name")` (JS) | Packages built for the Pyodide distribution (in `pyodide-lock.json`) | Less overhead. Loads the package's dependencies too. Recommended "to load micropip itself" and "when you are optimizing for size ... and do not need to install packages from PyPI with dependency resolution." |
| `micropip.install("name")` (Python) | Pure-Python wheels from PyPI, Pyodide packages, wheels from URLs | Does dependency resolution. The docs' general advice is micropip for everything else |
| `pyodide.loadPackagesFromImports(code)` | Distribution packages imported by `code` | Doesn't download from PyPI |

Rules from the docs:
- "Loading a package twice is not permitted."
- Loading from a custom wheel URL does no dependency resolution; "the file name must be a valid wheel name".
- micropip can only install from PyPI if the package has a **pure-Python wheel** (`py3-none-any`) or an Emscripten wasm32 wheel (FAQ: "Why can't Micropip find a 'pure Python wheel' for a package?").

## What Pyodide 314.0.8 ships (from `pyodide-lock.json`, verified)
- 357 packages. Includes: **nltk 3.9.4**, regex 2026.3.32, click 8.3.1, joblib 1.5.3, tqdm 4.67.3, micropip 0.11.1, numpy 2.4.6.
- **Not included: spacy, thinc** (and no WebAssembly wheels exist on PyPI for spacy, thinc, blis, cymem, preshed or murmurhash).
- The nltk recipe (`pyodide-recipes/packages/nltk/meta.yaml`) uses the PyPI `nltk-3.9.4-py3-none-any.whl` with run requirement `regex`.

## Decision for this project
```js
await pyodide.loadPackage("nltk");   // nltk 3.9.4 + regex, no micropip needed
```
- No micropip (saves a download, avoids version drift).
- Our own code is plain source, not a wheel: the worker fetches `site/py/pipeline/files.json`, then each listed `.py` file, and writes them to `/home/pyodide/pipeline/` so `from pipeline.nltk_features import analyze` works.

## Sources
- https://pyodide.org/en/stable/usage/loading-packages.html
- https://pyodide.org/en/stable/usage/packages-in-pyodide.html
- https://pyodide.org/en/stable/usage/faq.html
- https://github.com/pyodide/pyodide-recipes/blob/main/packages/nltk/meta.yaml
