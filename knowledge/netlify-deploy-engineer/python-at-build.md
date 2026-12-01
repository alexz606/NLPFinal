# Python in the Netlify build (docs › Manage build dependencies › Python)

## Choosing the Python version
> "The default Python version is determined by the site's selected build image."

Ways to set it:
- `PYTHON_VERSION` environment variable (we set it in `netlify.toml` under `[build.environment]`).
- `runtime.txt` in the base directory: "The file must include the version number _only_: `x.y`, with no trailing newline."
- `Pipfile` via Pipenv.
- "`runtime.txt` overrides `Pipfile`."

**Project choice:** `PYTHON_VERSION = "3.12"` in `netlify.toml` (one place for config). Don't also add `runtime.txt`.
Old forum gotcha: Heroku-style `python-3.12.1` in `runtime.txt` breaks the build.

## Installing dependencies
> "This creates a `requirements.txt` file that Netlify will use to install your dependencies by running `pip install`."

- Netlify runs `pip install -r requirements.txt` automatically before the build command when the file is in the base directory.
- "`requirements.txt` overrides `Pipfile`": if both exist, pip wins and the Pipfile dependencies are ignored.
- pip version "corresponds with the installed Python version".

## Our `requirements.txt`
```text
nltk==3.9.4
spacy==3.8.18
en_core_web_sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl
```
- `nltk==3.9.4` must match Pyodide's built-in nltk (see `../nltk-expert/versions-and-pyodide-parity.md`).
- Test-only packages go in `requirements-dev.txt` so the build stays small.

## NLTK data in the build
NLTK data isn't a pip package. Download it in the build command:
`python -m nltk.downloader -d ./nltk_data punkt_tab stopwords vader_lexicon movie_reviews sentence_polarity`.
NLTK 3.9.4 has no proxy restriction; if someone upgrades to 3.10.x and the build runs behind a proxy, `NLTK_ALLOW_PROXIED_URLOPEN=1` is needed.

## Sources
- https://docs.netlify.com/build/configure-builds/manage-dependencies/#python
- https://docs.netlify.com/build/configure-builds/available-software-at-build-time/
- https://www.netlify.com/blog/announcing-configurable-python-versions-in-netlify-builds
- https://answers.netlify.com/t/cannot-change-flask-application-python-version-with-runtime-txt/1465
