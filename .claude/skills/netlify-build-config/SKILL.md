---
name: netlify-build-config
description: "netlify.toml for this project: build command, publish directory, PYTHON_VERSION, headers, contexts, schema. Use when creating or changing netlify.toml or debugging a Netlify build."
user-invocable: false
---

# Netlify build config

- `netlify.toml` lives in the repo root and overrides UI settings. `[build] publish = "site"`; `[build.environment] PYTHON_VERSION = "3.13"` (the verified venv is 3.13.18).
- Build command, one step per line, each ending with `&&`:
  1. `python -m nltk.downloader -e -d ./nltk_data punkt_tab stopwords vader_lexicon movie_reviews sentence_polarity inaugural`
  2. `export NLTK_DATA=$PWD/nltk_data` and a `nltk.data.find(...)` guard (the downloader exits 0 even when a package fails)
  3. `python -m pipeline.build --out site/data`
  4. `python -m pipeline.evaluate --out site/data/eval.json`
  5. `python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site`
- Only files in the publish directory are deployed; `nltk_data/` and `pipeline/` are not (the bundler copies the browser modules to `site/py/pipeline/`).
- Add `"$schema" = "https://open-api.netlify.com/netlify.schema.json"` at the top for editor validation.
- No `[context.deploy-preview]` overrides: previews build the same output as production.

## Deeper reference
- [`knowledge/netlify-deploy-engineer/build-configuration.md`](../../../knowledge/netlify-deploy-engineer/build-configuration.md)
- [`knowledge/netlify-deploy-engineer/python-at-build.md`](../../../knowledge/netlify-deploy-engineer/python-at-build.md)

## Sources
- https://docs.netlify.com/build/configure-builds/file-based-configuration/
- https://docs.netlify.com/build/configure-builds/overview/
