# Nettie memory (netlify-deploy-engineer)

## Gotchas (verified)
- `python -m nltk.downloader` exits 0 even when a package fails. Without `-e` it prompts on stdin (EOFError in CI). With `-e` it breaks the loop but still exits 0. Add a `nltk.data.find(...)` guard after the download step (done in netlify.toml, after `export NLTK_DATA`).
- `NLTK_DATA` must be exported before the guard. The default NLTK search path does not include `./nltk_data`.
- Verified local paths: `tokenizers/punkt_tab/english/`, `corpora/stopwords/english`, `sentiment/vader_lexicon.zip/vader_lexicon/`, `corpora/movie_reviews`, `corpora/sentence_polarity`, `corpora/inaugural`.
- TOML `"""` multi-line command: write one bash statement per line, each ending with `&&`. Avoids TOML line-ending-backslash subtleties. Check with `bash -n` on the extracted string.
- Plan T6 wins over knowledge notes: PYTHON_VERSION "3.13" (venv is 3.13.18), bundler is `pipeline.bundle_pyodide` (includes the py-file copy). `knowledge/netlify-deploy-engineer/build-configuration.md` still shows 3.12 and `bundle_nltk_data`; needs a Mira update.
- Venv pins verified: nltk 3.9.4, spacy 3.8.18, en_core_web_sm 3.8.0, jsonschema 4.26.0, pytest 9.2.0. The model wheel URL returns HTTP 302 (redirect to the asset) from GitHub.

## Decisions
- `jsonschema` is a build dependency (build.py validates output), so it lives in requirements.txt, not dev-only. This differs from the python-packaging skill text, which says dev-only.
- `/py/*` gets no custom Cache-Control. A 1-day cache could pair a new worker.mjs with stale Python files. The knowledge note lists 86400 for `/py/*`; I deviated on purpose.
- No `[context.deploy-preview]` overrides: previews must build the same output as production.
- Headers: `X-Content-Type-Options: nosniff` on `/*`; `/data/*` 300 s; `/pyodide/*` 86400 s (no `immutable`).

## Process
- Don't run the downloader or the pipeline inside the shared checkout (`nltk.download` is forbidden by the plan; `site/data` is owned by Piper and Quinn). Validate with tomllib, `bash -n`, `packaging.Requirement`, `importlib.metadata`, `git check-ignore`.
