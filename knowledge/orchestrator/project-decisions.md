# Project decisions and verified facts

The contract for the first build is `docs/plan.md` (owner: orchestrator). This note condenses the decisions in it plus what the build proved. If this note and the plan disagree, the plan wins; tell the meta-agent.

## Decisions by the project lead
1. **Everything runs on Netlify.** No outside servers, APIs, Functions or hosting. Static CDNs for pinned libraries (Pyodide, Chart.js on jsDelivr) are allowed.
2. **App: the Speech & Lyrics Analyzer.** It analyzes speeches and song lyrics (plus a few sample movie reviews): sentiment and vocabulary richness **per section**, top words, collocations, people/places/groups, noun phrases and adjective-noun "aspects". Every panel is badged NLTK, spaCy or spaCy + NLTK.
3. **Architecture:** NLTK and spaCy run over the built-in library in the **Netlify build** and save static JSON; the browser shows it.
4. **"Analyze your own speech or lyrics":** NLTK runs **live in the browser with Pyodide**. spaCy is never in the browser; live results carry `"spacy": null`.
5. The team has 12 agents (`docs/expert-roster.md`), including the required NLTK and spaCy experts, an orchestrator and a meta-agent.

## Library and evaluation data
| Item | What | License |
|---|---|---|
| Speeches (5) | NLTK `inaugural`: 1789 Washington, 1865 Lincoln, 1933 F. D. Roosevelt, 1961 Kennedy, 2009 Obama | US government works, public domain (our reading; the corpus README states no license) |
| Songs (4) | `data/lyrics/`: Amazing Grace (1779), The Star-Spangled Banner (1814), America the Beautiful (1911 text), Home on the Range (traditional; Lomax 1910 form, not the 1873 text) | Public domain; typed by hand, not checked against a scan |
| Sample reviews (4) | `movie_reviews`, 2 pos + 2 neg, detokenized for display | CC BY 4.0 (Pang & Lee 2004) |
| Evaluation headline | VADER sentence mean on a seeded `movie_reviews` sample: 100 pos + 100 neg, `random.Random(42)` on sorted fileids | CC BY 4.0 |
| Evaluation reference | full `movie_reviews` (2,000) and full `sentence_polarity` (10,662) | CC BY 4.0 |

IMDB is not used.

## Interfaces (owners in `docs/plan.md` §2)
| Interface | Owner |
|---|---|
| `sections.normalize(text)`, `sections.split(text, kind)`; kinds `speech`, `lyrics`, `review` | nltk-expert (dataset-curator reviews) |
| `nltk_features.analyze(text, kind, max_chars=None)`, `sentiment_only(text, kind)`, `lemma_richness(lemmas)` | nltk-expert |
| `spacy_features.load_nlp()`, `lemmas(doc)`, `extract(doc, sections)`; patterns in `pipeline/entity_patterns.jsonl` | spacy-expert |
| `dataset.load_library()`, `eval_reviews(subset)`, `eval_sentences()`, `data/corpus.json` | dataset-curator |
| `site/data/{index.json, texts/<id>.json, build_info.json}`, `schema/*.schema.json`, fixtures | build-pipeline-engineer |
| `site/data/eval.json` via `python -m pipeline.evaluate` | evaluation-docs-analyst |
| Worker protocol, `site/pyodide-client.js`, `pipeline/bundle_pyodide.py` | pyodide-engineer |
| `data-testid` contract, `lib/panels.js` | frontend-engineer |

Text JSON has top-level `nltk` and `spacy` blocks; the live result is the same shape with `id "live"`, `source null`, `nltk.lemma_richness null` and `spacy null`.

## Technical decisions made from verified evidence (2026-12-01)
| Decision | Evidence |
|---|---|
| Pin **nltk==3.9.4** | Pyodide 314.0.8 ships nltk 3.9.4; nltk 3.10.4 fails in Pyodide (`os.geteuid` missing) |
| Pyodide **314.0.8** from jsDelivr, `.../pyodide/v314.0.8/full/pyodide.mjs`, in a **module** worker | Pyodide 314 dropped classic workers; cold load 4.7 s in headless Chrome |
| `spacy==3.8.18` + `en_core_web_sm` 3.8.0 by wheel URL; `jsonschema==4.26.0` in `requirements.txt` | spaCy docs: pin pipeline packages directly; `build.py` validates its output, so jsonschema is a runtime build dependency |
| **Python 3.13** via `PYTHON_VERSION = "3.13"` | Verified venv is 3.13.18; spaCy 3.8.18 and nltk 3.9.4 both run on it (CLAUDE.md earlier said 3.12) |
| Build command: NLTK download (incl. `inaugural`) + guard → `pipeline.build` → `pipeline.evaluate` → `pipeline.bundle_pyodide` | `netlify.toml`; eval is a separate command so `build.py` doesn't depend on it |
| `nltk_data.zip`: English-only `punkt_tab`, `stopwords/english`, `vader_lexicon.zip`, about **191 KB** (budget 1 MB) | Bundler output, deterministic across runs |
| Budgets: `index.json` ≤ 100 KB, each text ≤ 80 KB, `site/data/` ≤ 5 MB | Largest text (Obama 2009) 68.6 KB; all data about 352 KB |
| VADER per sentence, averaged per section | Full `movie_reviews`: 0.682 (sentence mean, threshold 0.1) vs 0.635 (whole document) |
| Collocations are built per sentence (`from_documents`) | No bigram spans a sentence boundary |
| Richness headline metric: MATTR (window 50) | Length-robust |
| Chart.js 4.6.1 pinned, UMD script | Charts fall back to their data table if `window.Chart` is missing |

## Known risks to plan around
- VADER was built for social-media text; speeches and hymns use archaic wording. Headline accuracy is on n = 200 reviews, so report the interval.
- The small spaCy model mislabels some entities on our texts (handled with ruler patterns and `ENTITY_BLOCKLIST`).
- First live analysis downloads several MB (Pyodide + nltk) plus our 191 KB zip.
- Song texts were typed by hand; a scan check is still open.

## Superseded parts of earlier docs
`docs/01`–`04` were written before the plan (nltk 3.10.4, classic worker, review-only app, `reviews/<id>.json`). Where they conflict with `docs/plan.md` or this file, **the plan wins, then this file**.

## Sources
- `docs/plan.md` (contract), `netlify.toml`, `requirements.txt`, `site/data/eval.json`, `site/data/build_info.json`
- https://pyodide.org/en/stable/project/changelog.html
- https://spacy.io/usage/models#production
