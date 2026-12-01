# Nettie memory (netlify-deploy-engineer)

## Gotchas (verified)
- `python -m nltk.downloader -e` exits 0 when a package is unknown (verified 2026-12-01 with nltk 3.9.4). Without `-e` it prompts on stdin and dies with EOFError in CI (exit 1). So `-e` only stops the prompt. The `nltk.data.find(...)` guard after the download is the real check. Comments must say this.
- pip hash-checking is all-or-nothing: one `--hash` line turns it on for every requirement. A hash on only the model wheel fails the install ("Hashes are required ... they are missing from some requirements"), verified. Full hashing needs a lock of all transitive deps.
- The spaCy model wheel is downloaded from GitHub Releases at build time. sha256 `1932429db727d4bff3deed6b34cfc05df17794f4a52eeb26cf8928f7c1a0fb85`, 12,806,118 bytes, name/version checked in METADATA (2026-12-01). Recorded in a comment only.
- `NLTK_DATA` must be exported before the guard. The default NLTK search path does not include `./nltk_data`.
- Verified local paths: `tokenizers/punkt_tab/english/`, `corpora/stopwords/english`, `sentiment/vader_lexicon.zip/vader_lexicon/`, `corpora/movie_reviews`, `corpora/sentence_polarity`, `corpora/inaugural`.
- TOML `"""` multi-line command: one bash statement per line, each ending with `&&`. Check by extracting with tomllib and running `bash -n` on the string.
- The system `python3` (/usr/local/bin) has no nltk. Use `/home/user/NLPFinal/.venv/bin/python` (3.13.18) for any nltk/pip checks.
- The `pip install --dry-run` test is masked by "Requirement already satisfied" in the venv. Use `--ignore-installed --no-index --find-links <scratch dir>` to test resolution.
- Venv pins verified: nltk 3.9.4, spacy 3.8.18, en_core_web_sm 3.8.0, jsonschema 4.26.0, pytest 9.2.0.
- Writing memory: the project memory is `/home/user/NLPFinal/.claude/agent-memory/netlify-deploy-engineer/MEMORY.md`. Don't write it to `/home/user/.claude/...` (I did once by mistake and removed it).

## Decisions
- Python is **3.13** (lead decision; verified 3.13.18). `PYTHON_VERSION = "3.13"` floats within 3.13.x. Parity and golden tests (`tests/test_parity.py`, `tests/pyodide/parity.mjs`, `tests/fixtures/`) catch drift. No `runtime.txt`.
- The build runs `pipeline.build`, `pipeline.evaluate --out site/data/eval.json`, and `pipeline.bundle_pyodide --nltk-data ./nltk_data --site site` (the bundler also copies `site/py/pipeline/*.py`). No separate `bundle_nltk_data` module.
- `jsonschema==4.26.0` is a runtime dependency in `requirements.txt` (build.py validates output). The python-packaging skill text says dev-only. That is out of date: the skill file is not mine to edit, so flag it to the orchestrator.
- `/py/*` gets no Cache-Control override. A 1-day cache could pair a new `worker.mjs` with stale Python files. The knowledge note used to say 86400. Deviation is deliberate.
- `/*` headers: `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`. `/data/*` 300 s. `/pyodide/*` 86400 s, no `immutable`.
- No `[context.deploy-preview]` overrides: previews must build the same output as production.
- No `--hash` pinning (see above). Escalate a full lock file to the lead.

## Process
- Don't run the downloader or the pipeline inside the shared checkout (`nltk.download` is forbidden by the plan; `site/data` is owned by Piper and Quinn). Use the scratchpad for downloads and tests.
- Validate with tomllib, `bash -n` on the extracted command, `packaging.Requirement` for each requirement line, `git check-ignore -v` for ignore rules.
- Other agents have uncommitted edits in the same tree. Touch only my own files and say so in the handoff.
