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

## Our file (planned; `pipeline.bundle_nltk_data` is a module the team will write)
```toml
"$schema" = "https://open-api.netlify.com/netlify.schema.json"

[build]
  publish = "site"
  command = """
    python -m nltk.downloader -d ./nltk_data punkt_tab stopwords vader_lexicon movie_reviews sentence_polarity && \
    NLTK_DATA=./nltk_data python -m pipeline.build --out site/data && \
    python -m pipeline.bundle_nltk_data --out site/pyodide/nltk_data.zip && \
    mkdir -p site/py && cp pipeline/nltk_features.py pipeline/sections.py site/py/
  """

[build.environment]
  PYTHON_VERSION = "3.12"

[[headers]]
  for = "/data/*"
  [headers.values]
    Cache-Control = "public, max-age=300"

[[headers]]
  for = "/pyodide/*"
  [headers.values]
    Cache-Control = "public, max-age=86400"
```

## Deploy contexts
`[context.production]` and `[context.deploy-preview]` can override `command` or `environment`. Example: a smaller dataset sample for previews (`SAMPLE_SIZE=40`) to speed up PR builds.

## Ignore builds (docs › Ignore builds)
`[build] ignore = "<command>"`: "An exit code of `1` indicates the contents have changed and the build process continues as usual. An exit code of `0` indicates that there are no changes and the build should stop." Docs example: `ignore = "git diff --quiet $CACHED_COMMIT_REF $COMMIT_REF packages/blog-1 packages/common"` (build only when those paths changed). For us: `ignore = "git diff --quiet $CACHED_COMMIT_REF $COMMIT_REF pipeline site requirements.txt netlify.toml"` skips docs-only commits. Optional.

## Sources
- https://docs.netlify.com/build/configure-builds/file-based-configuration/
- https://docs.netlify.com/build/configure-builds/overview/
- https://docs.netlify.com/build/configure-builds/environment-variables/
- https://docs.netlify.com/build/configure-builds/ignore-builds/
