# Deploy review of the QA test setup (Nettie on Quinn)

Reviewer: netlify-deploy-engineer (Nettie). Read-only review. No files edited, nothing committed.
Scope: `pytest.ini`, `tests/test_site_data.py`, `tests/test_parity.py`, `tests/pyodide/parity.mjs`, `e2e/` (package.json, helpers.mjs, app.test.mjs, a11y.test.mjs). Checked against `netlify.toml` and the generated `site/` tree in the working copy.

## Answers to the review questions

- **Do the tests exercise what Netlify publishes?** Mostly yes. `test_site_data.py` reads `site/data/` directly. `test_parity.py` and `parity.mjs` use `site/py/pipeline/` and `site/pyodide/nltk_data.zip`, and `test_parity.py:91-95` fails if the bundled `.py` files are stale. The e2e local server serves `site/` as the publish dir. The gap is that the e2e suite does not see the headers Netlify adds, and the data-dependent specs read the local checkout, not the URL under test (see B1).
- **Run against a Deploy Preview via `BASE_URL`?** Not yet. The UI shell works (`helpers.mjs:25`, `:66`). Data, eval, and CPython reference reads are local (see B1).
- **Do headers matter to any test?** No test references `Cache-Control`, `max-age`, or `x-content-type-options` (grep over `tests/` and `e2e/` is empty). The local server (`helpers.mjs:24-42`) sends none of the `netlify.toml` headers, so `/data/*` (300 s) and `/pyodide/*` (86400 s) are never verified (see S1).
- **Anything test-only in the publish dir?** No. `site/` contains no test, fixture, `node_modules`, or `https:` entries. `site/py/pipeline/` holds only the three bundled modules. `site/pyodide/nltk_data.zip` is 190,996 bytes with 6 entries (stopwords/english, vader_lexicon.zip, punkt_tab/english/*). It has no `movie_reviews` or `sentence_polarity`.
- **Any `https:` cache dir or `node_modules` committed?** No. `git ls-files` lists no such paths. `tests/pyodide/node_modules` and `e2e/node_modules` are ignored by `.gitignore:9` (`node_modules/`). A nested `https:` directory is ignored by `.gitignore:18` (`https:/`), verified in a scratch repo. `parity.mjs:18` and `smoke.mjs:26-28` set `packageCacheDir` inside `node_modules`, so Pyodide does not create `./https:/` in the tree.

## Blocking

### B1. e2e cannot run against a Deploy Preview on its own (BASE_URL is not enough)

Files and lines:
- `e2e/helpers.mjs:67`: `siteBuilt()` is skipped under BASE_URL, but the data reads below still use the local checkout.
- `e2e/helpers.mjs:71-73`: `indexJson()`, `textJson()`, `evalExists()` read `site/data/` on disk, not the URL under test.
- `e2e/helpers.mjs:76-85`: `cpythonAnalyze()` needs a local `.venv` (or `python3`) with `pipeline` and `nltk_data`.
- `e2e/app.test.mjs:35`, `:47`, `:66`, `:108`, `:112`, `:198`: call those helpers.
- `e2e/a11y.test.mjs:43`: iterates `indexJson().texts` to scan every text page.

Why it is blocking: the release gate is "Deploy Preview builds, QA approves" (`git-pr-workflow` skill). A runner that is pointed at a preview will fail on a clean checkout with no `site/data`, and on a checkout with a different local build it can pass or fail for the wrong reason. The suite then does not test the artifact that Netlify actually published.

Concrete fix:
1. In `helpers.mjs`, add `async function getJson(base, rel)` that uses `fetch(new URL(rel, base))` when `process.env.BASE_URL` is set and falls back to `readFileSync` otherwise. Route `indexJson`, `textJson`, and `evalExists` (become an HTTP 200 check) through it. Make the callers `await` the results.
2. Replace the live CPython reference at `app.test.mjs:198` with a committed expected-value fixture. Generate it once from CPython and save it as `tests/fixtures/live_expected.json` with `{text, kind, compound_mean, ...}`. The test then needs no Python at runtime. Keep `cpythonAnalyze` only for the local, non-BASE_URL run if you want it.
3. Verify with: `BASE_URL=https://<preview-url>/ node --test --test-concurrency=1 e2e/` from a clean clone where `site/data/` has not been built.

## Should-fix

### S1. No test checks the Netlify headers that the release depends on

- `netlify.toml:21-22` (`X-Content-Type-Options: nosniff` on `/*`), `:27-29` (`/data/*` max-age=300), `:33-35` (`/pyodide/*` max-age=86400).
- No test or helper references these. `helpers.mjs:24-42` serves files with `content-type` only.

Concrete fix: add `e2e/headers.test.mjs` that runs only when `BASE_URL` is set (otherwise it is skipped with a clear message, since the local server does not apply `netlify.toml`). Fetch:
- `${BASE_URL}` (or `index.html`): `x-content-type-options` equals `nosniff`.
- `${BASE_URL}data/index.json`: `cache-control` includes `max-age=300`.
- `${BASE_URL}pyodide/nltk_data.zip`: `cache-control` includes `max-age=86400` and does not include `immutable`.
- `${BASE_URL}index.html`: `cache-control` includes `max-age=0`, which is the Netlify default.

### S2. Per-text size cap disagrees with the data budget, and the current output is over the skill budget

- `tests/test_site_data.py:134`: per-text cap is 80 KB.
- The `data-size-budgeting` skill: each `reviews/<id>.json` <= 60 KB. The file is `texts/` in this repo, not `reviews/`.
- Current output: `site/data/texts/speech-2009-obama.json` is 68,610 bytes. It passes the 80 KB test but fails the 60 KB skill budget.
- `tests/test_site_data.py:136`: total `site/data` cap is 5 MB; the skill says 15 MB.

Concrete fix: Olive or Piper decides one number for each and records it in `data-size-budgeting` and `test_site_data.py`. If 60 KB stands, trim `speech-2009-obama.json` (top_words is capped at 25; check the sentence text and collocations) and set line 134 to `60 * 1024`. Then rerun `pytest -q tests/test_site_data.py`.

### S3. Nothing checks the browser zip contents or its budget

- `tests/test_parity.py:91-95` checks the bundled `.py` sources but not `site/pyodide/nltk_data.zip`.
- `pipeline/bundle_pyodide.py:21` sets `MAX_ZIP_BYTES = 1_000_000`, and the allowlist lives only in the bundler.

Why it matters: the project rule "never ship the review corpora to the browser" is enforced only by the bundler's allowlist. A future edit to `DATA_ENTRIES` would pass every test.

Concrete fix: add to `tests/test_parity.py` (or `test_site_data.py`):
```python
def test_browser_zip_contents():
    import zipfile
    z = zipfile.ZipFile(ROOT / "site/pyodide/nltk_data.zip")
    names = z.namelist()
    assert all(n.startswith("nltk_data/") for n in names)
    assert not any(("movie_reviews" in n) or ("sentence_polarity" in n) for n in names)
    assert (ROOT / "site/pyodide/nltk_data.zip").stat().st_size <= 1_000_000
```

### S4. `siteBuilt()` checks too few files, so live tests fail with unclear errors

- `e2e/helpers.mjs:67` checks only `index.html`, `app.js`, `data/index.json`.
- The Analyze and live tests need `worker.mjs`, `pyodide/nltk_data.zip`, `py/pipeline/nltk_features.py`, and `data/eval.json` (`app.test.mjs:112`, `:196-212`).

Concrete fix: extend the list at `helpers.mjs:67` to those four files, and use the same list in `a11y.test.mjs:9-10`.

### S5. Assertion named "one entry per sentence" does not check the count

- `e2e/app.test.mjs:83-89`: the test is named "one entry per sentence", but line 88 only asserts `count() >= 1` wrapped in `assert.equal(..., true)`.

Concrete fix: compute the expected count from the JSON and compare:
```js
const d = textJson("song-amazing-grace");
const n = d.sections.flatMap((s) => s.sentences).length;
assert.equal(await page.locator('[data-testid="sentence-text"]').count(), n);
```
If the view does not render one element per sentence, rename the test instead, and tell Felix (frontend) so the contract in `docs/plan.md` section 6 matches.

## Nit

- `e2e/helpers.mjs:45`: hard-coded `/opt/pw-browsers/chromium` fallback. Prefer `CHROMIUM_PATH` only, and document it in `e2e/package.json` or the plan.
- `e2e/app.test.mjs:112`: duplicates the eval path with `new URL("../site/data/eval.json", ...)`. Goes away with B1; until then use the helper.
- `e2e/helpers.mjs:31`: `file.startsWith(root)` has no separator check. Safe today because `path.join` normalizes `..`, but `path.relative` is the clearer guard.
- `e2e/package.json:6`: the `*.test.mjs` glob in the npm script works only in POSIX shells.
- `pytest.ini:3-4`: add `addopts = --strict-markers` so a typo in a marker fails.
- `tests/test_site_data.py:17-18`: `EXPECTED_N = 13` and the group counts are hard-coded. Fine for now; keep in step with the builder.

## Open questions (for Olive)

1. No CI config exists (`.github/` is absent). Nothing runs pytest or the e2e suite on PRs or against Deploy Previews, so the QA gate is manual. Decide whether a runner is in scope. Netlify itself builds previews, but it does not run these tests.
2. Confirm the Netlify Deploy Previews for this site are publicly reachable (not behind Visitor Access). A protected preview returns 401 to the e2e runner.
3. The headers in `netlify.toml` are not in the knowledge note's policy table for `/py/*`. This is deliberate (see the Nettie memory decision), so no test change is needed, but the note should be updated by Mira.

## Verified (no action needed)

- `python -m pytest -q -p no:cacheprovider tests/test_site_data.py` with `PYTHONDONTWRITEBYTECODE=1`: 34 passed (0.73 s) when this review ran. An earlier run found `eval.json` missing because another agent was regenerating `site/data/`; it was present on the next run.
- `netlify.toml` parses with `tomllib`. `publish = "site"`. The build command passes `bash -n`. The command runs `bundle_pyodide` after `build` and `evaluate`, so the parity inputs exist at deploy time.
- `site/worker.mjs:89` and `:94` load assets from `new URL("./...", import.meta.url)`, so previews on any path work.
- Exact versions: `e2e/package.json` pins `playwright` 1.63.0 and `@axe-core/playwright` 4.14.1; `tests/pyodide/package.json` pins `pyodide` 314.0.8. The lock files agree.
- Not run here: the e2e suite (needs Chromium and the jsDelivr CDN) and the parity test (needs Node and CDN access). Both are reviewed by reading only.
