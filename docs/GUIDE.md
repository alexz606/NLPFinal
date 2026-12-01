# Step-by-step guide: clone, build, test, deploy

The order is: clone, venv, data, build, test, serve, deploy. Commands match `netlify.toml` and the README.

Repository: https://github.com/alexz606/NLPFinal

## What you need
- Git, Python 3.13 (the Netlify build uses `PYTHON_VERSION = "3.13"`), and Node.js only if you want to run the browser tests.
- A free Netlify account and a GitHub account (for the deploy step).
- Internet for the first build: NLTK data and the pinned packages are downloaded once. Live analysis in the browser also loads Pyodide from jsDelivr.

## 1. Clone
```bash
git clone https://github.com/alexz606/NLPFinal.git
cd NLPFinal
```

## 2. Create the Python environment
```bash
python3.13 -m venv .venv
. .venv/bin/activate
pip install -r requirements-dev.txt     # pins: nltk 3.9.4, spacy 3.8.18, en_core_web_sm 3.8.0, jsonschema, pytest
```
Do not change the pinned versions on their own. NLTK 3.9.4 is the version built into Pyodide 314.0.8, and the browser and the build must give the same numbers.

## 3. Download the NLTK data
```bash
python -m nltk.downloader -d ./nltk_data punkt_tab stopwords vader_lexicon movie_reviews sentence_polarity inaugural
export NLTK_DATA=$PWD/nltk_data
```
`nltk_data/` is not committed.

## 4. Build the data locally
```bash
python -m pipeline.build --out site/data                       # analyzes the 13 built-in texts, writes JSON
python -m pipeline.evaluate --out site/data/eval.json          # VADER accuracy on labelled reviews (about 25 s)
python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site   # browser data bundle + Python files
```
Generated files (`site/data/`, `site/py/`, `site/pyodide/nltk_data.zip`) are never committed.

## 5. Look at the site
```bash
python -m http.server 8080 -d site
```
Open http://localhost:8080/ . Check the Library, one text page, About the model, Resources, and Analyze your own text (the first run downloads several MB).

## 6. Test
```bash
python -m pytest tests -q
```
Browser tests (optional, need Node.js):
```bash
(cd tests/pyodide && npm ci) && (cd e2e && npm ci)
python -m http.server 8080 -d site > /dev/null 2>&1 & SERVER=$!
BASE_URL=http://localhost:8080/ node --test e2e/
kill $SERVER
```
Tests that need the CDN can be skipped offline with `OFFLINE=1`.

## 7. Deploy to Netlify
`netlify.toml` already holds the settings, so nothing needs typing into the Netlify form beyond choosing the repository.
1. Push the repository to GitHub.
2. In Netlify: Add new site, Import an existing project, pick the GitHub repository.
3. Accept the settings read from `netlify.toml`: publish directory `site`, Python 3.13 via `PYTHON_VERSION`, and the build command (download NLTK data, build, evaluate, bundle).
4. Click Deploy. The first build takes several minutes because it installs spaCy and the model.
5. Open the `*.netlify.app` address. Every pull request also gets a deploy preview.

Settings that matter in `netlify.toml`: `publish = "site"`, `PYTHON_VERSION = "3.13"`, and a build command whose every line ends with `&&`, so any failing step fails the deploy. No environment variables are needed. To check a deploy, open it under Deploys in Netlify and read the log for `nltk_data OK` and the accuracy lines from `pipeline.evaluate`; pull requests get a deploy preview with its own URL.

Netlify docs: [file-based configuration](https://docs.netlify.com/build/configure-builds/file-based-configuration/), [Python dependencies](https://docs.netlify.com/build/configure-builds/manage-dependencies/#python), [available software and PYTHON_VERSION](https://docs.netlify.com/build/configure-builds/available-software-at-build-time/), [deploy previews](https://docs.netlify.com/deploy/deploy-types/deploy-previews/).

## 8. If something goes wrong
- `LookupError: Resource ... not found` means NLTK data is missing: repeat step 3 and re-export `NLTK_DATA`.
- Netlify build fails on Python: check the build log shows Python 3.13 and that `requirements.txt` installed.
- Analyze page stays on "loading": the browser must reach `cdn.jsdelivr.net`; WebAssembly must be enabled.
- Numbers differ from the report: check `pip freeze` against the pins (nltk 3.9.4 first).

## Limits to keep in mind
Sentiment is VADER, a word list with rules. It was tested on movie reviews only (headline: 0.660 correct on a 200-review sample, 95% interval 0.592 to 0.722, about plus or minus 6.5 points; 0.682 on all 2,000 reviews; 0.671 on folds 6-10; the 0.1 cut-off was chosen on the same corpus; details in [report.md](report.md) and the About page, `#/about`), so read speech and lyric sentiment as a reading aid.

More: [report](report.md), [README](https://github.com/alexz606/NLPFinal#readme), Resources page on the site (`#/resources`).
