# netlify.toml (docs › File-based configuration)

> "if you have conflicting configuration values, settings specified in `netlify.toml` override any corresponding settings in the Netlify UI."

- Location: repo root (otherwise set the base or package directory).
- "All paths configured in the `netlify.toml` should be absolute paths relative to the base directory, which is the root by default (`/`)."
- `[build]` keys: `base`, `publish`, `command`, `environment`, `processing`.
- "The `[build]` command runs in the Bash shell, allowing you to add Bash-compatible syntax."
- Schema: add `"$schema" = "https://open-api.netlify.com/netlify.schema.json"` at the top. Netlify ignores the key; editors validate with it. A file that passes the schema "can still fail to build" (for example, a missing directory).
- Secrets: the docs recommend declaring sensitive environment variables in the UI, not in `netlify.toml`. We have no secrets.

## Definitions (docs › Build configuration overview)
- **Base directory**: where Netlify looks for dependency files, installs dependencies and runs the build command.
- **Publish directory**: deploy-ready files. "Only files in the publish directory are deployed."
- **Functions directory**: we don't have one.

## Our file (as of the fix round, 2026-12-01; the repo's `netlify.toml` is the source of truth)
- `PYTHON_VERSION = "3.13"` (lead decision; verified locally with Python 3.13.18). It floats within 3.13.x. Parity and golden tests catch output drift after a patch bump.
- Command, one bash statement per line, each ending with `&&`:
  1. `python -m nltk.downloader -e -d ./nltk_data punkt_tab stopwords vader_lexicon movie_reviews sentence_polarity inaugural`
  2. `export NLTK_DATA=$PWD/nltk_data`
  3. `python -c "... nltk.data.find(...) ..."` guard, which is the real check that data arrived
  4. `python -m pipeline.build --out site/data` (writes JSON, validates against `schema/` with jsonschema)
  5. `python -m pipeline.evaluate --out site/data/eval.json` (VADER evaluation, also part of the build)
  6. `python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site` (writes `site/pyodide/nltk_data.zip` and copies `site/py/pipeline/*.py`)
- `-e` on the downloader only prevents the stdin prompt in CI. It does not make a failed download exit non-zero. Verified: unknown package = exit 0 with `-e`, and exit 1 with an EOF error without it. The `nltk.data.find` guard is what fails the build.
- Headers: `/*` (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`), `/data/*` (`max-age=300`), `/pyodide/*` (`max-age=86400`). No Cache-Control on `/py/*` (see headers-caching.md).
- No `[context.deploy-preview]` overrides: previews must build the same output as production.

## Deploy contexts
`[context.production]` and `[context.deploy-preview]` can override `command` or `environment`. We don't do this, so previews match production.

## Ignore builds (docs › Ignore builds)
`[build] ignore = "<command>"`: "An exit code of `1` indicates the contents have changed and the build process continues as usual. An exit code of `0` indicates that there are no changes and the build should stop." Docs example: `ignore = "git diff --quiet $CACHED_COMMIT_REF $COMMIT_REF packages/blog-1 packages/common"` (build only when those paths changed). Not used by us yet. Option: `ignore = "git diff --quiet $CACHED_COMMIT_REF $COMMIT_REF pipeline site requirements.txt netlify.toml"` skips docs-only commits. Needs the lead's approval, since it changes when previews are built.

## Sources
- https://docs.netlify.com/build/configure-builds/file-based-configuration/
- https://docs.netlify.com/build/configure-builds/overview/
- https://docs.netlify.com/build/configure-builds/environment-variables/
- https://docs.netlify.com/build/configure-builds/ignore-builds/
