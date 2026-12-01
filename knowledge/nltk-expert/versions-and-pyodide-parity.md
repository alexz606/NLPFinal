# NLTK versions and Pyodide parity

## Decision: pin `nltk==3.9.4` everywhere
The same `pipeline/nltk_features.py` runs in two places:
1. **Netlify build** (CPython 3.13; verified venv 3.13.18), over the 13 library texts.
2. **Browser** (Pyodide 314.0.8, Python 3.14.2), on the user's own speech or lyrics.

Parity holds across that Python gap (3.13 CPython == 3.14 Pyodide on our inputs; `tests/test_parity.py`).

Pyodide 314.0.8 ships **nltk 3.9.4** as a built-in package (from `pyodide-lock.json` on the jsDelivr CDN; the recipe is `pyodide/pyodide-recipes/packages/nltk/meta.yaml`, depending on `regex`). Pinning the build to the same version means identical tokenizers, lexicon and code.

## Verified on 2026-12-01
| Test | Result |
|---|---|
| Pyodide 314.0.8 + `loadPackage("nltk")` (3.9.4) + `nltk_data.zip` → `sent_tokenize`, `word_tokenize`, stopwords, VADER | ✅ works; ~3.7 s total in Node 22 |
| Same sentences in CPython, nltk 3.10.4 | compound `[0.7539, 0.5994, -0.6249]`, identical to Pyodide 3.9.4 |
| Full smoke test (Lincoln 1861) on CPython nltk 3.9.4 vs 3.10.4 | identical tokens, types, TTR, collocations and section sentiment |
| Pyodide + `micropip.install("nltk==3.10.4")` | ❌ installs, then fails: `AttributeError: module 'os' has no attribute 'geteuid'` |

## Why 3.10.x fails in Pyodide
NLTK 3.10.4 (released 2026-10-20) routes every file path, download and archive through a new sandbox (`nltk.pathsec`). It checks file ownership and permissions ("a data root ... that another account can write to is skipped"), which needs `os.geteuid`. Emscripten's Python has no such call.

Other 3.10.x changes to know about (from the NLTK ChangeLog):
- The downloader refuses proxied fetches unless `NLTK_ALLOW_PROXIED_URLOPEN=1` (or `nltk.pathsec.ALLOW_PROXIED_FETCH = True`).
- `/tmp` is not a data root; data must be inside `nltk.data.path` directories.
- `stopwords.words("english-extended")` was added in 3.10.4, so **don't use it** (absent in 3.9.4).
- 3.10.5 (unreleased) makes loading retired pickles (`punkt`, `averaged_perceptron_tagger`, ...) raise `ValueError` with the replacement name.

## Upgrade rule
Only move off 3.9.4 when Pyodide ships a newer nltk that passes `tests/pyodide/parity.mjs`. Change `requirements.txt` and the Pyodide version together, in one PR.

## Sources
- NLTK ChangeLog: https://github.com/nltk/nltk/blob/develop/ChangeLog
- Pyodide nltk recipe: https://github.com/pyodide/pyodide-recipes/blob/main/packages/nltk/meta.yaml
- Pyodide 314.0.8 lock file: https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide-lock.json
- NLTK on PyPI: https://pypi.org/project/nltk/3.9.4/
