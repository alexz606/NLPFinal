# Parity test: the same review gives the same numbers in the build and in the browser

Why: `pipeline/nltk_features.py` runs in CPython (Netlify build) and in Pyodide (browser). Any difference (NLTK version, data files, Python version behavior) would make the live analysis disagree with the library pages.

## Known-good baseline (verified 2026-12-01)
| Input sentence | compound (CPython nltk 3.9.4 / 3.10.4, and Pyodide nltk 3.9.4) |
|---|---|
| The acting was not great, but the soundtrack is AMAZING! | 0.7539 |
| I loved it. | 0.5994 |
| Worst ending ever. | -0.6249 |
| Great cast. | 0.6249 |
| Terrible plot! | -0.5255 |

## Test design
1. Pick 5 fixed reviews (3 from `movie_reviews`, 2 hand-written with paragraphs, caps and "!").
2. CPython: `python -c "import nltk_features, json; print(json.dumps(nltk_features.analyze(text)))"` → `expected/*.json`.
3. Node: load `pyodide@314.0.8`, `loadPackage("nltk")`, unpack `site/pyodide/nltk_data.zip`, write `nltk_features.py` + `sections.py` into the FS, run `analyze` on the same texts.
4. Compare the JSON: exact for integers and strings, `abs < 1e-9` for floats.

Node gotcha (verified): `unpackArchive` rejects a Node `Buffer`; pass `new Uint8Array(readFileSync(path))`.
Set `packageBaseUrl: "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/"` when loading in Node so packages come from the CDN.

## Failure meaning
- Version mismatch: check `nltk.__version__` in both (must both be 3.9.4).
- Data mismatch: the zip is missing a resource or contains a different `punkt_tab`.
- Never "fix" by loosening the tolerance.

## Sources
- `../pyodide-engineer/verified-test.md`
- https://pyodide.org/en/stable/usage/quickstart.html
- https://www.npmjs.com/package/pyodide
