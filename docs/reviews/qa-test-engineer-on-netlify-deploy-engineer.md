# QA review of netlify.toml, requirements*.txt, .gitignore (Quinn)

Scope: read-only review. No generated files touched. Checked against the real CLIs (`--help`), `.venv` (Python 3.13.18, nltk 3.9.4, spacy 3.8.18, jsonschema 4.26.0, pytest 9.2.0, en_core_web_sm 3.8.0).

## Blocking
None found.

## Should-fix

1. netlify.toml:8 - `-e` (exit-on-error) does not work. I ran `python -m nltk.downloader -e -d <dir> nosuchpkg_zz` and the exit code was 0. A failed download therefore does not stop the build at this line. The guard on line 10 is what catches it: with `NLTK_DATA=/nonexistent`, `nltk.data.find` exits 1. So the build does fail correctly, but only because of the guard.
   Fix: keep the guard and fix the comment on lines 3-4 so nobody relies on `-e`. Either drop `-e` or add `# -e is a no-op; the nltk.data.find guard is the real check`.

2. netlify.toml:10 - the guard checks existence only. `-d ./nltk_data` leaves both the `.zip` and the unzipped dir. `bundle_pyodide` needs `corpora/stopwords/english` (a file), `tokenizers/punkt_tab/english` and `sentiment/vader_lexicon.zip`. All of these pass today (guard prints OK with `NLTK_DATA=$PWD/nltk_data`).
   Fix: no change needed to the paths. Optionally add a size check, since a truncated download could pass `find`. Low risk, so this is a should-fix only because of the false-confidence comment.

3. requirements.txt:41 - `en_core_web_sm` is fetched from github.com at install time. A GitHub outage or rate limit breaks the deploy, and there is no hash.
   Fix: acceptable for a student project, but add `# build-time download from GitHub releases; pin is exact` and consider `--hash` pinning. If you want zero extra hosts, vendor the wheel (about 12 MB) instead. Decide with the orchestrator.

4. netlify.toml:17 - `PYTHON_VERSION = "3.13"` matches the venv (3.13.18) and spaCy 3.8.18 has 3.13 wheels, so the major.minor is consistent. Netlify resolves "3.13" to its latest 3.13.x, which is not guaranteed to be 3.13.18, and the nltk/spacy pins are exact.
   Fix: acceptable. Add a `tests/` assertion or a comment that the venv and deploy must stay on 3.13, and re-run the parity and golden tests if Netlify's patch release changes the output.

## Nit

1. netlify.toml:1 - `$schema` is valid. Keep it.
2. netlify.toml:9 - `export NLTK_DATA=...` works because it is the same shell session, since `command` is one multi-line string. Note that `bundle_pyodide` also gets `--nltk-data ./nltk_data` explicitly, which is good.
3. netlify.toml:20-23 - only `X-Content-Type-Options` is set. Consider `Referrer-Policy = "same-origin"`. A CSP is out of scope, because the page loads Pyodide from `cdn.jsdelivr.net`, so `script-src` would need that host.
4. netlify.toml:32-35 - `/pyodide/*` max-age 86400 with no `immutable` is right for an unhashed zip. The `/data/*` cache of 300 is fine. `/py/*` (copied pipeline files that the worker fetches) falls under the Netlify default, which is OK.
5. netlify.toml:6 - `publish = "site"` is correct. The data, py and pyodide output all live under `site/`, and `worker.mjs` is tracked.
6. .gitignore:4-6 - the `pyodide/nltk_data.zip.tmp` that `bundle_pyodide` writes before `os.replace` would not be ignored if a build is interrupted.
   Fix: add `site/pyodide/*.tmp`.
7. .gitignore:18 - `https:/` is unanchored, so it matches a `https:` dir at any depth. That is intended, but `/https:/` would be tighter. It currently matches (`git check-ignore -v` confirmed).
8. requirements-dev.txt:2 - `-r requirements.txt` pulls in jsonschema. It lacks `pytest` plugins, but none are used. Playwright and Pyodide parity tests use npm (`e2e/package.json`, `tests/pyodide/package.json`). Document that `npm ci` in those dirs is needed for local runs.

## Verified OK

- **Command order and flags.** I ran `--help` on each:
  - `pipeline.build --out OUT` (also `--manifest`, `--only`).
  - `pipeline.evaluate --out OUT`.
  - `pipeline.bundle_pyodide --nltk-data --site`.
  The toml uses them correctly. Order is download, guard, build, evaluate, bundle. `bundle_pyodide` creates `site/pyodide` itself (`mkdir parents=True`), and exits 1 on a missing file or when the zip is over 1,000,000 bytes.
- **Failure propagation.** Every line except the last ends in `&&`, and the last step's exit code is the command's exit code. The guard exits 1 on missing data (tested).
- **.gitignore coverage.** `git check-ignore -v` confirms `site/data/`, `site/py/`, `site/pyodide/nltk_data.zip`, `nltk_data` and `https:/x` are ignored. It also lists `.venv`, `node_modules/` (matches `e2e/node_modules` too), `test-results/`, `playwright-report/`, `.env*` and caches.
- **Source files are not ignored.** `site/app.js`, `pipeline/build.py`, `schema/*.json`, `data/`, `e2e/*` and the `package*.json` files are not matched. `data/corpus.json` and `data/lyrics/` are tracked, as they should be.
- **Pins.** nltk==3.9.4 matches Pyodide 314.0.8's bundled nltk and the installed venv.
