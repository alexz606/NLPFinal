# Expert roster: agents to design, build, test and deploy the Speech & Lyrics Analyzer

## Decisions this roster is built on

- **Everything runs on Netlify.** There are no outside servers, databases or APIs.
- **The contract is [plan.md](plan.md)** (file ownership, interfaces, JSON shape, acceptance checks). Where older docs disagree, the plan wins.
- **Build time (Netlify build, Python 3.13):** NLTK and spaCy run over a **13-text library**: 5 NLTK `inaugural` speeches, 4 public-domain songs and 4 sample `movie_reviews`. The results are saved as static JSON (`site/data/index.json`, `texts/<id>.json`, `build_info.json`). A separate step evaluates VADER on a **seeded 200-review `movie_reviews` sample** (headline), with full `movie_reviews` and `sentence_polarity` as reference (`eval.json`). Build command: `pipeline.build`, then `pipeline.evaluate`, then `pipeline.bundle_pyodide`.
- **Runtime (browser):** a static site shows those results. **"Analyze your own speech or lyrics"** runs **NLTK live in the browser through Pyodide** (VADER, tokens, richness, collocations); live results have `"spacy": null`. spaCy runs only at build time, because it has no browser build (see [04-netlify-deployment.md](04-netlify-deployment.md); data background in [03-datasets.md](03-datasets.md)).

Because of this, the team has **no** backend/API engineer, database admin, auth or security-ops role, container/Kubernetes/cloud-infra engineer, or ML-training/GPU engineer. Nothing in the app needs them. Netlify Functions are not used either, since they can't run Python.

---

## The roster (12 agents)

| # | Agent | One-line job description |
|---|---|---|
| 1 | **Orchestrator** | Lead the team: break the project into tasks, assign them, set the order, merge results, and decide when each milestone is done. |
| 2 | **Meta agent** | Design and improve the team itself: write and tune each agent's prompt and skill set, check handoffs, and fix gaps or overlaps between roles. |
| 3 | **NLTK expert** ★ | Own everything NLTK, plus section splitting: tokenizing, stopwords, richness metrics, top words and collocations, VADER by sentence and section, in two modules that run both in the build and in Pyodide. |
| 4 | **spaCy expert** ★ | Own everything spaCy at build time: NER (people, places, groups), noun phrases, lemmas, dependency-based aspects, plus filtering of noisy entities. |
| 5 | **Dataset & licensing curator** | Prepare the library (speeches, songs, sample reviews) and the evaluation data, review the section rules, and document sources, licenses and citations. |
| 6 | **Build pipeline engineer** | Write `pipeline/build.py`, which runs the NLTK and spaCy modules over the library and writes deterministic, size-budgeted JSON that matches the schema in `schema/`. |
| 7 | **Pyodide / in-browser Python engineer** | Make NLTK run in the browser: a Web Worker that loads Pyodide, NLTK and a zipped `nltk_data`, and runs the shared `pipeline` modules on the user's text. |
| 8 | **Frontend engineer** | Build the static site (HTML/CSS/JS): Library, Text detail, "Analyze your own speech or lyrics", About and Resources views, loading and error states. |
| 9 | **UX & data-visualization designer** | Design the screens and charts: sentiment-by-section, richness-by-section, entity and noun-phrase lists, text highlighted by sentiment, so a non-expert can read the results. |
| 10 | **Netlify deployment engineer** | Own `netlify.toml` (`PYTHON_VERSION = "3.13"`), `requirements.txt`, the build command, caching, headers, deploy previews, and the build-time budget. |
| 11 | **QA & test engineer** | Test every layer: Python unit tests, JSON schema checks, build-versus-browser parity tests, browser end-to-end tests, accessibility and performance checks. |
| 12 | **Evaluation & documentation analyst** | Measure and explain the NLP results (VADER accuracy on the labelled movie reviews, error analysis, limitations), and write the README, the in-app About and Resources content, the guide and the final report. |

★ = required roles.

### Who hands work to whom

```
                    Meta agent (shapes the team)
                            │
                       Orchestrator
   ┌──────────┬──────────┬──┴───────┬──────────────┬─────────────┐
 Dataset   NLTK expert  spaCy    UX/dataviz      Netlify       Evaluation &
 curator       │       expert    designer        deploy eng.   docs analyst
   │           ├──────────┤          │               │              │
   └──────► Build pipeline engineer ─┼──► JSON ──► Frontend engineer │
               │                     │               ▲              │
          NLTK module ──────► Pyodide engineer ──────┘              │
                                                                    │
                    QA & test engineer checks everything ◄──────────┘
```

---

## Role details

Each role lists what it **delivers** and what it **must not** do, so the meta agent can write focused prompts.

1. **Orchestrator**
   - Delivers: `docs/plan.md` (M0 contract, then M1 data + pipeline, M2 static UI, M3 Pyodide live mode, M4 tests + deploy, M5 report; launch waves and peer-review pairs), task assignments, merged pull requests, release go/no-go.
   - Must not: write feature code itself, or approve its own merges without QA sign-off.
2. **Meta agent**
   - Delivers: agent prompts and skill lists (from this file), handoff templates, a review of each agent's first output, and roster changes when a gap appears.
   - Must not: do project tasks, or change project decisions (those belong to the orchestrator and the project lead).
3. **NLTK expert**
   - Delivers: `pipeline/sections.py` (`normalize`, `split(text, kind)` for kinds `speech`, `lyrics`, `review`) and `pipeline/nltk_features.py` (`analyze(text, kind, max_chars=None)`, `sentiment_only(text, kind)`, `lemma_richness(lemmas)`), which import **only NLTK, the standard library and `from . import sections`** so they also run in Pyodide. Covers tokens, stopwords, TTR/MATTR/hapax, top words, per-sentence collocations, VADER per sentence → per section.
   - Must not: import spaCy, or depend on files outside `nltk_data`.
4. **spaCy expert**
   - Delivers: `pipeline/spacy_features.py` (`load_nlp()`, `lemmas(doc)`, `extract(doc, sections)`) with `en_core_web_sm`: entities grouped as people/places/groups, cleaned noun phrases, adjective-noun aspects, lemmas for the NLTK expert, an `entity_ruler` with patterns in `pipeline/entity_patterns.jsonl`, and an entity blocklist.
   - Must not: be needed at runtime. All of its output goes into JSON.
5. **Dataset & licensing curator**
   - Delivers: `pipeline/dataset.py` (library loader, seeded 200-review evaluation sample: 100 pos + 100 neg, seed 42), `data/corpus.json` manifest, `data/lyrics/*.txt`, `data/CREDITS.md`, citations and license notes; reviews the section rules owned by the NLTK expert.
6. **Build pipeline engineer**
   - Delivers: `pipeline/build.py`, `site/data/index.json`, `site/data/texts/<id>.json`, `site/data/build_info.json` (`eval.json` comes from `pipeline.evaluate`), `schema/*.schema.json` and fixtures, deterministic output (sorted keys, fixed rounding), and size budgets (index ≤ 100 KB, each text ≤ 80 KB, `site/data/` ≤ 5 MB).
7. **Pyodide engineer**
   - Delivers: `site/worker.mjs` (module worker, Pyodide 314.0.8 pinned), `site/pyodide-client.js` (`warmUp`, `analyzeText`), `pipeline/bundle_pyodide.py` writing `site/pyodide/nltk_data.zip` (English-only `punkt_tab`, `stopwords`, `vader_lexicon`; about 191 KB) and `site/py/pipeline/*.py`, progress stages for first load, and a fallback message if WebAssembly fails.
8. **Frontend engineer**
   - Delivers: `site/index.html`, `app.js`, `styles.css`, `views/*.js`, `lib/*.js`, hash routing (`#/`, `#/text/<id>`, `#/analyze`, `#/about`, `#/resources`), fetching JSON, NLTK/spaCy badges, the `data-testid` contract, the client connection, and responsive, accessible markup.
9. **UX & data-viz designer**
   - Delivers: `docs/design/ui-spec.md`: wireframes, chart specs (type, axes, scales, colors for negative/neutral/positive, light and dark), the empty state for texts with no people or places, and plain-language labels for metrics.
10. **Netlify deployment engineer**
    - Delivers: `netlify.toml` (build command, `publish = "site"`, `PYTHON_VERSION = "3.13"`, cache headers), `requirements.txt` (nltk, spaCy, the model wheel URL, jsonschema), `requirements-dev.txt`, a working deploy preview per pull request, and build-time and size reports.
11. **QA & test engineer**
    - Delivers: `pytest` suite, generated-data checks, a **parity test** (the same text gives the same NLTK numbers in CPython and in Pyodide), Playwright (library, `node --test`) end-to-end tests against a local server or the deploy preview, and accessibility (axe) and performance (Lighthouse) checks.
12. **Evaluation & documentation analyst**
    - Delivers: `pipeline/evaluate.py` → `eval.json`: accuracy, precision/recall and confusion matrix for VADER on the seeded 200-review sample (headline) and on full `movie_reviews` and `sentence_polarity` (reference), an error analysis (e.g. sarcasm, negation, long reviews), a spot-check of spaCy entities, `site/content/{about,resources}.json`, `docs/GUIDE.md`, the README and the final report.

---

## Skills, and which agents share them

Agent codes: **ORC** Orchestrator · **META** Meta agent · **NLTK** NLTK expert · **SPCY** spaCy expert · **DATA** Dataset curator · **PIPE** Build pipeline engineer · **PYO** Pyodide engineer · **FE** Frontend engineer · **UX** UX & data-viz designer · **NET** Netlify deployment engineer · **QA** QA & test engineer · **EVAL** Evaluation & docs analyst

### NLP skills

| Skill | What it covers | Agents |
|---|---|---|
| NLTK tokenizing and sentence splitting | `punkt_tab`, `PunktTokenizer.span_tokenize`, `word_tokenize` | NLTK, PYO, QA |
| Stopwords, frequency and collocations | `stopwords`, `FreqDist`, n-grams, `BigramCollocationFinder.from_documents` per sentence (likelihood ratio) | NLTK, EVAL |
| Vocabulary-richness metrics | TTR, MATTR, hapax ratio, Yule's K, why length matters | NLTK, EVAL, UX |
| VADER sentiment | `SentimentIntensityAnalyzer`, compound thresholds, sentence → section averaging, known weaknesses | NLTK, EVAL, PYO, QA |
| NLTK data management | downloader (incl. `inaugural`), `NLTK_DATA`, the minimal browser zip, `NLTK_ALLOW_PROXIED_URLOPEN` | NLTK, PIPE, PYO, NET |
| spaCy pipeline and models | `en_core_web_sm`, `nlp.pipe`, pipeline components, model install by wheel URL | SPCY, PIPE, NET |
| Named entity recognition | OntoNotes labels, grouping into people/places/groups, filtering false positives, `entity_ruler` | SPCY, EVAL |
| Noun chunks and lemmas | `doc.noun_chunks`, pronoun filtering, normalizing; `token.lemma_` | SPCY, NLTK |
| Dependency parsing | `dep_`, `head`, `amod`/`acomp` adjective-noun aspects | SPCY |
| Text sectioning | Paragraph, stanza and equal-chunk section rules (`sections.split(text, kind)`) | DATA, NLTK, SPCY |
| Sentiment evaluation | Accuracy, precision/recall/F1, confusion matrix, error analysis on the seeded 200-review sample and full reference sets | EVAL, NLTK, QA |

### Data skills

| Skill | What it covers | Agents |
|---|---|---|
| Library and evaluation data (`review-datasets` skill) | `inaugural` speeches, public-domain songs, `movie_reviews` samples, `sentence_polarity`; size, labels, citations | DATA, EVAL, NLTK |
| Licensing and attribution | Dataset terms, citations, public-domain rules | DATA, EVAL |
| JSON schema / data contract | Designing and validating `index.json`, `texts/<id>.json`, `eval.json`, `build_info.json` and the live result | PIPE, FE, QA, UX |
| Data size budgeting | Keeping JSON and `nltk_data.zip` small for fast pages | PIPE, PYO, NET |

### Python and build skills

| Skill | What it covers | Agents |
|---|---|---|
| Python 3.13 packaging | `requirements.txt`, pinned versions, wheel URLs, virtualenvs | PIPE, NET, NLTK, SPCY |
| Pure-Python, browser-portable code | Writing modules with no compiled dependencies so they run in Pyodide | NLTK, PYO |
| Deterministic batch processing | Stable ordering, rounding, reproducible builds | PIPE, QA |
| Python testing (`pytest`) | Unit tests, fixtures, schema and parity tests | QA, NLTK, SPCY, PIPE |

### Browser skills

| Skill | What it covers | Agents |
|---|---|---|
| Pyodide and WebAssembly | `loadPyodide`, `loadPackage("nltk")`, `micropip`, virtual filesystem, `unpackArchive`, version pinning | PYO, QA |
| Web Workers | Running Python off the main thread, message protocol, progress events | PYO, FE |
| Static frontend (HTML/CSS/JS) | No framework, no build step; fetching JSON, hash routing, forms | FE, UX |
| Data visualization | Chart.js 4.6.1 bar charts with table fallbacks, sentiment color scales | UX, FE |
| Accessibility | Semantic HTML, keyboard use, color contrast, axe checks | UX, FE, QA |
| Browser performance | First-load cost of Pyodide, lazy loading, caching, Lighthouse | PYO, FE, NET, QA |
| End-to-end browser testing | Playwright library under `node --test`, local server or deploy previews | QA, FE |

### Netlify skills

| Skill | What it covers | Agents |
|---|---|---|
| Netlify build configuration | `netlify.toml`, build command, `publish`, `PYTHON_VERSION` | NET, PIPE |
| Netlify platform limits | What runs where (build vs Functions vs Edge vs CDN), build-time limits | NET, ORC, META, PYO |
| Static hosting and headers | Cache-Control, WASM MIME types, deploy previews | NET, FE, PYO |
| Git and pull-request workflow | Branches, PRs, CI checks, merging to `main` | ORC, NET, QA, all builders |

### Coordination skills

| Skill | What it covers | Agents |
|---|---|---|
| Task planning and milestones | Breaking work down, ordering dependencies, definition of done | ORC, META |
| Agent prompt and skill design | Writing role prompts, tool access, handoff templates | META, ORC |
| Cross-agent handoffs | Interface specs (JSON contract, worker messages, shared NLTK module) | ORC, META, PIPE, PYO, FE |
| Technical writing | READMEs, in-app explanations, the final report | EVAL, ORC, DATA |
| Reviewing other agents' work | Code review, checking outputs against the docs | ORC, META, QA |

### Agent × skill-area matrix (summary)

| Agent | NLP | Data | Python/build | Browser | Netlify | Coordination |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| ORC | | | | | ● | ● |
| META | | | | | ● | ● |
| NLTK | ● | ● | ● | | | |
| SPCY | ● | | ● | | | |
| DATA | ● | ● | | | | ● |
| PIPE | ● | ● | ● | | ● | ● |
| PYO | ● | ● | ● | ● | ● | ● |
| FE | | ● | | ● | ● | ● |
| UX | ● | ● | | ● | | |
| NET | ● | ● | ● | ● | ● | |
| QA | ● | ● | ● | ● | ● | ● |
| EVAL | ● | ● | | | | ● |

**Skills held by the most agents:** Git/PR workflow (every agent that writes code), cross-agent handoffs (5 agents), and VADER sentiment, NLTK data management, the JSON contract, Python packaging, Python testing, Netlify platform limits and browser performance (4 agents each). These are the places where a misunderstanding would spread, so the meta agent should give those agents identical reference material (the docs in this folder) and the same definitions.

**Single-owner skills:** dependency parsing (SPCY). The aspects panel depends on it; if that agent is unavailable, the orchestrator should treat aspects as optional for the release.

Names, models and personalities: [agent-brains.md](agent-brains.md). Lessons from the first build: [lessons-first-build.md](../knowledge/meta-agent/lessons-first-build.md).
