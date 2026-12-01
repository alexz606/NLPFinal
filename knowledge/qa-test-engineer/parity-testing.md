# Parity test: the same text gives the same numbers in the build and in the browser

Why: `pipeline/sections.py` and `pipeline/nltk_features.py` run in CPython (Netlify build) and in Pyodide (browser). Any difference (NLTK version, data files, Python version behavior) would make the live analysis disagree with the library pages.

## Known-good baseline (verified 2026-12-01)
| Input sentence | compound (CPython nltk 3.9.4 / 3.10.4, and Pyodide nltk 3.9.4) |
|---|---|
| The acting was not great, but the soundtrack is AMAZING! | 0.7539 |
| I loved it. | 0.5994 |
| Worst ending ever. | -0.6249 |
| Great cast. | 0.6249 |
| Terrible plot! | -0.5255 |

## Test design (as built)
1. Inputs: `tests/fixtures/parity_inputs.json` (6 texts with a `kind` each: 4 review, 1 lyrics, 1 speech).
2. CPython: `tests/test_parity.py` calls `pipeline.nltk_features.analyze(text, kind)`.
3. Node: `tests/pyodide/parity.mjs` loads `pyodide@314.0.8`, `loadPackage("nltk")`, unpacks `site/pyodide/nltk_data.zip`, writes `site/py/pipeline/*.py` into the FS and runs `analyze` on the same inputs.
4. Compare the JSON: exact for integers and strings, `abs < 1e-9` for floats.
5. Fails (not skips) if `node_modules` or the zip are missing, or if `site/py/pipeline/` differs from `pipeline/` (stale bundle). Skips only with `OFFLINE=1`.

Node gotcha (verified): `unpackArchive` rejects a Node `Buffer`; pass `new Uint8Array(readFileSync(path))`.
Set `packageBaseUrl: "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/"` **and** `packageCacheDir` when loading in Node; without `packageCacheDir` wheels are cached in a relative `./https:/...` folder.

## Failure meaning
- Version mismatch: check `nltk.__version__` in both (must both be 3.9.4).
- Data mismatch: the zip is missing a resource or contains a different `punkt_tab`.
- Never "fix" by loosening the tolerance.

## Sources
- `../pyodide-engineer/verified-test.md`
- https://pyodide.org/en/stable/usage/quickstart.html
- https://www.npmjs.com/package/pyodide
