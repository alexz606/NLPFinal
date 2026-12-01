# Python in the Netlify build (docs › Manage build dependencies › Python)

## Choosing the Python version
> "The default Python version is determined by the site's selected build image."

Ways to set it:
- `PYTHON_VERSION` environment variable (we set it in `netlify.toml` under `[build.environment]`).
- `runtime.txt` in the base directory: "The file must include the version number _only_: `x.y`, with no trailing newline."
- `Pipfile` via Pipenv.
- "`runtime.txt` overrides `Pipfile`."

**Project choice (lead decision): `PYTHON_VERSION = "3.13"`** in `netlify.toml`, the version we verified locally (`.venv` = Python 3.13.18). Don't also add `runtime.txt`.
- "3.13" floats within 3.13.x (Netlify uses its latest 3.13 patch). Output drift from a patch bump is caught by the parity and golden tests, not by the pin.
- Old forum gotcha: Heroku-style `python-3.13.x` in `runtime.txt` breaks the build.

## Installing dependencies
> "This creates a `requirements.txt` file that Netlify will use to install your dependencies by running `pip install`."

- Netlify runs `pip install -r requirements.txt` automatically before the build command when the file is in the base directory.
- "`requirements.txt` overrides `Pipfile`": if both exist, pip wins and the Pipfile dependencies are ignored.
- pip version "corresponds with the installed Python version".

## Our `requirements.txt` (runtime; all pinned)
```text
nltk==3.9.4
spacy==3.8.18
en_core_web_sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl
jsonschema==4.26.0
```
- `nltk==3.9.4` must match Pyodide's built-in nltk (see `../nltk-expert/versions-and-pyodide-parity.md`).
- `jsonschema` is a **runtime** build dependency: `pipeline/build.py` validates the output against `schema/`. It is in `requirements.txt`, not dev-only.
- `requirements-dev.txt` = `-r requirements.txt` + `pytest==9.2.0`. Test-only packages go there so the build stays small.
- The model wheel is downloaded from **GitHub Releases** during the build. A GitHub outage or rate limit breaks the deploy, and there is no mirror. The wheel's sha256 (downloaded 2026-12-01, 12,806,118 bytes) is `1932429db727d4bff3deed6b34cfc05df17794f4a52eeb26cf8928f7c1a0fb85`. It is recorded in a comment, not enforced.

## Why there is no `--hash` on the wheel line (verified)
- pip's hash-checking mode is all-or-nothing. "it turns on automatically when any package has a hash."
- Test: a requirements file with `--hash` on the wheel and no hash on `jsonschema` fails with "Hashes are required in --require-hashes mode, but they are missing from some requirements."
- Enforcing hashes therefore needs hashes for every transitive dependency of spacy and nltk too (a full lock file, for example `pip-compile --generate-hashes`). That is a separate decision for the lead.

## NLTK data in the build
NLTK data isn't a pip package. Download it in the build command:
`python -m nltk.downloader -e -d ./nltk_data punkt_tab stopwords vader_lexicon movie_reviews sentence_polarity inaugural`.
`-e` prevents the stdin prompt in CI. It does **not** make a failed download exit non-zero (verified: exit 0 for an unknown package). Check the data with `nltk.data.find` after the download.
NLTK 3.9.4 has no proxy restriction; if someone upgrades to 3.10.x and the build runs behind a proxy, `NLTK_ALLOW_PROXIED_URLOPEN=1` is needed.

## Sources
- https://docs.netlify.com/build/configure-builds/manage-dependencies/#python
- https://docs.netlify.com/build/configure-builds/available-software-at-build-time/
- https://www.netlify.com/blog/announcing-configurable-python-versions-in-netlify-builds
- https://answers.netlify.com/t/cannot-change-flask-application-python-version-with-runtime-txt/1465
- https://pip.pypa.io/en/stable/topics/secure-installs/ (hash-checking mode)
