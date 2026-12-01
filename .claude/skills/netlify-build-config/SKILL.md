---
name: netlify-build-config
description: "netlify.toml for this project: build command, publish directory, PYTHON_VERSION, headers, contexts, schema. Use when creating or changing netlify.toml or debugging a Netlify build."
user-invocable: false
---

# Netlify build config

- `netlify.toml` lives in the repo root and overrides UI settings.
- `[build] publish = "site"`, `command = "python -m nltk.downloader -d ./nltk_data punkt_tab stopwords vader_lexicon movie_reviews sentence_polarity && NLTK_DATA=./nltk_data python -m pipeline.build --out site/data"`.
- `[build.environment] PYTHON_VERSION = "3.12"`.
- Only files in the publish directory are deployed; `nltk_data/` and `pipeline/` are not.
- Add `"$schema" = "https://open-api.netlify.com/netlify.schema.json"` at the top for editor validation.
- The build command runs in Bash; chain steps with `&&` so a failure fails the deploy.

## Deeper reference
- [`knowledge/netlify-deploy-engineer/build-configuration.md`](../../../knowledge/netlify-deploy-engineer/build-configuration.md)
- [`knowledge/netlify-deploy-engineer/python-at-build.md`](../../../knowledge/netlify-deploy-engineer/python-at-build.md)

## Sources
- https://docs.netlify.com/build/configure-builds/file-based-configuration/
- https://docs.netlify.com/build/configure-builds/overview/
