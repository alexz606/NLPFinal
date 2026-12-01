# Speech & Lyrics Analyzer

A static web app that shows **how the tone and the vocabulary change from section to section** of a speech, a song or a movie review, and who and what the text mentions. It is an NLP final project that uses **both NLTK and spaCy**.

- **At Netlify build time** Python runs NLTK and spaCy over the built-in texts and writes plain JSON files.
- **In your browser** the site draws that JSON with Chart.js. The "Analyze your own text" page runs **NLTK live in the browser with Pyodide** (Python compiled to WebAssembly) in a background worker. Your text never leaves your device.
- There are no servers, no Netlify Functions and no outside APIs. It is deployed only on Netlify.

Read the [limitations](#limitations) before you trust a number. Sentiment is a word-list estimate, tested on movie reviews only.

Screenshots: none are committed. Run the site locally (below) to see it.

## How it works

| Result | Library | When |
|---|---|---|
| Sentences, tokens, sections (stanzas, paragraphs or equal parts) | NLTK (Punkt) | build, and live in the browser |
| Sentiment per sentence and per section (VADER) | NLTK | build, and live in the browser |
| Vocabulary variety (MATTR, type-token ratio, hapaxes), top words, key phrases (collocations) | NLTK | build, and live in the browser |
| People, places, groups (named entities) | spaCy `en_core_web_sm` plus a small EntityRuler | build only |
| Noun phrases, lemmas | spaCy | build only |
| VADER accuracy tables | NLTK metrics | build (`pipeline/evaluate.py`) |

spaCy has no WebAssembly build, so text you paste into the Analyze page gets no entities or noun phrases. Every panel in the app carries an NLTK or spaCy badge.

Pipeline files: `pipeline/` (`dataset.py`, `sections.py`, `nltk_features.py`, `spacy_features.py`, `build.py`, `evaluate.py`, `bundle_pyodide.py`). The JSON contract is in `schema/`. Versions are pinned together: `nltk==3.9.4` (the version built into Pyodide 314.0.8), `spacy==3.8.18`, `en_core_web_sm` 3.8.0.

## Run it locally

You need Git and Python 3.13. Details and timings: [docs/GUIDE.md](docs/GUIDE.md).

```bash
git clone https://github.com/alexz606/NLPFinal.git
cd NLPFinal
python3.13 -m venv .venv
. .venv/bin/activate
pip install -r requirements-dev.txt
python -m nltk.downloader -d ./nltk_data punkt_tab stopwords vader_lexicon movie_reviews sentence_polarity inaugural
export NLTK_DATA=$PWD/nltk_data
python -m pipeline.build --out site/data
python -m pipeline.evaluate --out site/data/eval.json
python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site
python -m pytest tests -q
python -m http.server 8080 -d site
```

Open http://localhost:8080/ . Generated folders (`nltk_data/`, `site/data/`, `site/py/`, `site/pyodide/nltk_data.zip`) are not committed.

## Deploy to Netlify

1. Push the repository to GitHub (this project: https://github.com/alexz606/NLPFinal).
2. In Netlify choose **Add new site**, then **Import an existing project**, then GitHub, and pick `alexz606/NLPFinal`.
3. Netlify reads `netlify.toml` from the repo root, so leave the form fields as they are:
   - Python **3.13** (`PYTHON_VERSION = "3.13"`);
   - publish directory **`site`**;
   - build command: download the NLTK data, check it, run `pipeline.build`, `pipeline.evaluate` and `pipeline.bundle_pyodide`. Every line ends with `&&`, so any failing step fails the deploy.
   Netlify first runs `pip install -r requirements.txt` (NLTK, spaCy, the model wheel, jsonschema).
4. **No environment variables are needed.** Do not add any.
5. Click **Deploy**. The first build takes several minutes (it installs spaCy and downloads the corpora).
6. **Check the deploy log:** Netlify, Deploys, click the deploy, open the log. Look for `nltk_data OK`, then the accuracy lines from `pipeline.evaluate` (for example `reviews_sample_sentence_mean n=200 acc=0.660`).
7. **Check the deploy preview:** every pull request gets its own preview URL under Deploys (Deploy Preview). Open it, then check the Library, one text page, About the model, Resources, and Analyze your own text.

Troubleshooting:
- `LookupError: Resource ... not found`: the NLTK download step failed. Retry the deploy (Deploys, Trigger deploy, Clear cache and deploy site).
- Wrong Python version in the log: check `PYTHON_VERSION` in `netlify.toml` and that no site-level setting overrides it.
- `pip install` fails: check that `requirements.txt` still has the pinned versions and the `en_core_web_sm` wheel URL.
- Accuracy numbers differ from the table below: compare `pip freeze` with the pins (NLTK must be 3.9.4).
- Analyze page stays on "loading": the browser must reach `cdn.jsdelivr.net` (Pyodide) and have WebAssembly enabled.
- Blank site: the publish directory must be `site`, and the build must have written `site/data/`.

More: [Netlify file-based configuration](https://docs.netlify.com/build/configure-builds/file-based-configuration/), [deploy previews](https://docs.netlify.com/deploy/deploy-types/deploy-previews/).

## Results

Accuracy is the share of reviews (or snippets) whose predicted label, positive or negative, matches the label in the data. Guessing scores 0.50. Figures are from `python -m pipeline.evaluate` with NLTK 3.9.4. Intervals are 95% Wilson intervals.

| Method (cut-off) | Data | n | Accuracy | 95% interval |
|---|---|---|---|---|
| **Headline:** mean of sentence scores (0.1) | 200-review balanced sample (seed 42) | 200 | **0.660** | 0.592 to 0.722 |
| Whole review in one go (0) | same sample | 200 | 0.625 | 0.556 to 0.689 |
| Mean of sentence scores (0.1) | all `movie_reviews` | 2,000 | 0.682 | 0.661 to 0.702 |
| Mean of sentence scores (0.1) | folds 6-10 only | 1,000 | 0.671 | not computed |
| Whole review in one go (0) | all `movie_reviews` | 2,000 | 0.638 | 0.617 to 0.659 |
| Single snippet (0) | all `sentence_polarity` | 10,662 | 0.612 | 0.603 to 0.621 |

Read this with care: the 0.1 cut-off was chosen earlier on the same movie-review corpus, so the headline is slightly optimistic. As a check, re-choosing it on folds 1-5 (0.06) and scoring folds 6-10 gives 0.668 against 0.671 for 0.1. The 200-review headline carries about plus or minus 6.5 points of sampling error. On the sample VADER labels 80% of negative reviews correctly but only 52% of positive ones. Review labels come from the reviewer's rating; `sentence_polarity` labels are critics' fresh or rotten verdicts, not star ratings. Full method and error analysis: [docs/report.md](docs/report.md).

## Limitations

- Sentiment is lexicon-based tone (VADER), not truth. It misses sarcasm, irony and topic-dependent words.
- It was tested on movie reviews only. We have no labelled speeches or lyrics, so accuracy on them is unknown; read their sentiment as a reading aid.
- The headline interval is wide (about plus or minus 6.5 points). Differences of a few points between methods are not meaningful.
- The 0.1 cut-off was chosen on the same corpus (see Results).
- `movie_reviews` is lowercase, which hurts spaCy entity recognition. Facility and work-of-art labels are the least reliable.
- spaCy results exist only for the built-in texts, not for text you paste in.
- Song texts were typed by hand and not checked against a scan.

## Data & credits

- **Movie reviews and review snippets:** Bo Pang and Lillian Lee, *Sentiment Polarity Dataset v2.0* (ACL 2004) and *Sentence Polarity Dataset v1.0* (ACL 2005), via the NLTK data index, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source: https://www.cs.cornell.edu/people/pabo/movie-review-data/ . Review text is shown detokenized.
- **Inaugural addresses:** NLTK inaugural corpus, compiled by Kathleen Ahrens from C-SPAN sources. We treat the speeches as US government works in the public domain.
- **Songs:** public-domain texts typed by hand from the standard public-domain texts; each song's page shows its source note.
- **VADER lexicon:** Hutto and Gilbert (2014), MIT license, [vaderSentiment](https://github.com/cjhutto/vaderSentiment).
- **NLTK:** Bird, Klein and Loper, [Apache-2.0](https://github.com/nltk/nltk/blob/develop/LICENSE.txt). **spaCy** and `en_core_web_sm` (trained on OntoNotes 5): [MIT](https://github.com/explosion/spaCy/blob/master/LICENSE). **Chart.js:** [MIT](https://github.com/chartjs/Chart.js/blob/master/LICENSE.md). **Pyodide:** MPL-2.0.
- NLTK data index: https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/index.xml . Full list: [data/CREDITS.md](data/CREDITS.md).

## More

- [docs/GUIDE.md](docs/GUIDE.md): step-by-step clone, build, test and deploy.
- In the app: the Resources page (`#/resources`) lists every link the project relies on; About the model is at `#/about`.
- [docs/report.md](docs/report.md): final report.
- Agent team docs: [CLAUDE.md](CLAUDE.md) (rules and decisions), [docs/agent-brains.md](docs/agent-brains.md) (who does what).
