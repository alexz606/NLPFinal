# Expert roster: agents to design, build, test and deploy the analyzer

## Decisions this roster is built on

- **Everything runs on Netlify.** There are no outside servers, databases or APIs.
- **Build time (Netlify build, Python):** NLTK and spaCy run over the **review dataset** (NLTK `movie_reviews` + `sentence_polarity`; see [03-datasets.md](03-datasets.md)). The results are saved as static JSON.
- **Runtime (browser):** a static site shows those results. **"Analyze your own review"** runs **NLTK live in the browser through Pyodide** (VADER, tokens, richness, collocations). spaCy runs only at build time, because it has no browser build (see [04-netlify-deployment.md](04-netlify-deployment.md)).

Because of this, the team has **no** backend/API engineer, database admin, auth or security-ops role, container/Kubernetes/cloud-infra engineer, or ML-training/GPU engineer. Nothing in the app needs them. Netlify Functions are not used either, since they can't run Python.

---

## The roster (12 agents)

| # | Agent | One-line job description |
|---|---|---|
| 1 | **Orchestrator** | Lead the team: break the project into tasks, assign them, set the order, merge results, and decide when each milestone is done. |
| 2 | **Meta agent** | Design and improve the team itself: write and tune each agent's prompt and skill set, check handoffs, and fix gaps or overlaps between roles. |
| 3 | **NLTK expert** ★ | Own everything NLTK: tokenizing, stopwords, richness metrics, frequency and collocations, VADER by sentence and section, in one module that runs both in the build and in Pyodide. |
| 4 | **spaCy expert** ★ | Own everything spaCy at build time: NER (people, places, groups), noun chunks, lemmas, POS and dependency features, plus filtering of noisy entities. |
| 5 | **Dataset & licensing curator** | Prepare the review dataset (and any optional public-domain texts), define the section rules for a review, and document sources, licenses and citations. |
| 6 | **Build pipeline engineer** | Write `pipeline/build.py`, which runs the NLTK and spaCy modules over the dataset and writes deterministic, size-budgeted JSON that matches the agreed schema. |
| 7 | **Pyodide / in-browser Python engineer** | Make NLTK run in the browser: a Web Worker that loads Pyodide, NLTK and a zipped `nltk_data`, and runs the shared NLTK module on the user's review. |
| 8 | **Frontend engineer** | Build the static site (HTML/CSS/JS): dataset browser, review detail view, "Analyze your own review" form, loading and error states. |
| 9 | **UX & data-visualization designer** | Design the screens and charts: sentiment-by-section, richness-by-section, entity and noun-phrase lists, text highlighted by sentiment, so a non-expert can read the results. |
| 10 | **Netlify deployment engineer** | Own `netlify.toml`, `requirements.txt`, `runtime.txt`, the build command, caching, headers, deploy previews, and the build-time budget. |
| 11 | **QA & test engineer** | Test every layer: Python unit tests, JSON schema checks, build-versus-browser parity tests, browser end-to-end tests, accessibility and performance checks. |
| 12 | **Evaluation & documentation analyst** | Measure and explain the NLP results (VADER accuracy on the labelled reviews, error analysis, limitations), and write the README, the in-app "About the model" panel and the final report. |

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
   - Delivers: task plan and milestones (M1 data + pipeline, M2 static UI, M3 Pyodide live mode, M4 tests + deploy, M5 report), task assignments, merged pull requests, release go/no-go.
   - Must not: write feature code itself, or approve its own merges without QA sign-off.
2. **Meta agent**
   - Delivers: agent prompts and skill lists (from this file), handoff templates, a review of each agent's first output, and roster changes when a gap appears.
   - Must not: do project tasks, or change project decisions (those belong to the orchestrator and the project lead).
3. **NLTK expert**
   - Delivers: `pipeline/nltk_features.py`, which imports **only NLTK and the standard library** so it also runs in Pyodide. Covers sentence split, tokens, stopwords, TTR/MATTR/hapax, `FreqDist`, collocations, VADER per sentence → per section, and lemma-based richness given spaCy lemmas.
   - Must not: import spaCy, or depend on files outside `nltk_data`.
4. **spaCy expert**
   - Delivers: `pipeline/spacy_features.py`, covering `en_core_web_sm` loading, `nlp.pipe` batching, entities grouped as people/places/groups, cleaned noun chunks, lemmas for the NLTK expert, dependency features, and an entity blocklist / `entity_ruler`.
   - Must not: be needed at runtime. All of its output goes into JSON.
5. **Dataset & licensing curator**
   - Delivers: dataset loader, the subset shown in the UI (e.g. a balanced sample of reviews, with the full sets used for evaluation), section rules (for example, paragraphs, else N equal sentence chunks), `corpus.json` manifest, citations and license notes.
6. **Build pipeline engineer**
   - Delivers: `pipeline/build.py`, `site/data/index.json`, `site/data/reviews/<id>.json`, `site/data/eval.json`, the JSON Schema, deterministic output (sorted keys, fixed rounding), and a size budget for the deployed data.
7. **Pyodide engineer**
   - Delivers: `site/worker.js`, a pinned Pyodide version, `site/pyodide/nltk_data.zip` (only `punkt_tab`, `stopwords`, `vader_lexicon`), the code that loads `nltk_features.py` into the worker, a progress indicator for first load, and a fallback message if WebAssembly fails.
8. **Frontend engineer**
   - Delivers: `site/index.html`, `app.js`, `styles.css`, routing between list, detail and analyze views, fetching JSON, the worker connection, and responsive, accessible markup.
9. **UX & data-viz designer**
   - Delivers: wireframes, chart specs (type, axes, scales, colors for negative/neutral/positive, light and dark), the empty state for reviews with no people or places, and plain-language labels for metrics.
10. **Netlify deployment engineer**
    - Delivers: `netlify.toml` (build command, `publish = "site"`, `PYTHON_VERSION`, cache headers), `requirements.txt` with the spaCy model wheel URL, `runtime.txt`, a working deploy preview per pull request, and build-time and size reports.
11. **QA & test engineer**
    - Delivers: `pytest` suite, schema validation in the build, a **parity test** (the same review gives the same NLTK numbers in CPython and in Pyodide), Playwright end-to-end tests against the deploy preview, and accessibility (axe) and performance (Lighthouse) checks.
12. **Evaluation & documentation analyst**
    - Delivers: accuracy, precision/recall and confusion matrix for VADER on `movie_reviews` and `sentence_polarity`, an error analysis (e.g. sarcasm, negation, long reviews), a spot-check of spaCy entities, the "About the model" panel text, the project README and the final report.

---

## Skills, and which agents share them

Agent codes: **ORC** Orchestrator · **META** Meta agent · **NLTK** NLTK expert · **SPCY** spaCy expert · **DATA** Dataset curator · **PIPE** Build pipeline engineer · **PYO** Pyodide engineer · **FE** Frontend engineer · **UX** UX & data-viz designer · **NET** Netlify deployment engineer · **QA** QA & test engineer · **EVAL** Evaluation & docs analyst

### NLP skills

| Skill | What it covers | Agents |
|---|---|---|
| NLTK tokenizing and sentence splitting | `punkt_tab`, `word_tokenize`, `sent_tokenize`, `RegexpTokenizer` | NLTK, PYO, QA |
| Stopwords, frequency and collocations | `stopwords`, `FreqDist`, n-grams, `BigramCollocationFinder` (PMI, likelihood ratio) | NLTK, EVAL |
| Vocabulary-richness metrics | TTR, MATTR, hapax ratio, Yule's K, why length matters | NLTK, EVAL, UX |
| VADER sentiment | `SentimentIntensityAnalyzer`, compound thresholds, sentence → section averaging, known weaknesses | NLTK, EVAL, PYO, QA |
| NLTK data management | `nltk.download`, `NLTK_DATA`, choosing the minimal package set, `NLTK_ALLOW_PROXIED_URLOPEN` | NLTK, PIPE, PYO, NET |
| spaCy pipeline and models | `en_core_web_sm`, `nlp.pipe`, pipeline components, model install by wheel URL | SPCY, PIPE, NET |
| Named entity recognition | OntoNotes labels, grouping into people/places/groups, filtering false positives, `entity_ruler` | SPCY, EVAL |
| Noun chunks and lemmas | `doc.noun_chunks`, pronoun filtering, normalizing; `token.lemma_` | SPCY, NLTK |
| Dependency parsing | `dep_`, `head`, subject–verb–object triples, `amod` adjectives, displaCy | SPCY |
| Text sectioning | Paragraph and equal-chunk section rules for reviews (stanza/line rules if lyrics are added) | DATA, NLTK, SPCY |
| Sentiment evaluation | Accuracy, precision/recall/F1, confusion matrix, error analysis on labelled reviews | EVAL, NLTK, QA |

### Data skills

| Skill | What it covers | Agents |
|---|---|---|
| Review dataset knowledge | `movie_reviews`, `sentence_polarity`, IMDB 50k; size, labels, citations | DATA, EVAL, NLTK |
| Licensing and attribution | Dataset terms, citations, public-domain rules | DATA, EVAL |
| JSON schema / data contract | Designing and validating the per-review JSON | PIPE, FE, QA, UX |
| Data size budgeting | Keeping JSON and `nltk_data.zip` small for fast pages | PIPE, PYO, NET |

### Python and build skills

| Skill | What it covers | Agents |
|---|---|---|
| Python 3.12 packaging | `requirements.txt`, pinned versions, wheel URLs, virtualenvs | PIPE, NET, NLTK, SPCY |
| Pure-Python, browser-portable code | Writing modules with no compiled dependencies so they run in Pyodide | NLTK, PYO |
| Deterministic batch processing | Stable ordering, rounding, reproducible builds | PIPE, QA |
| Python testing (`pytest`) | Unit tests, fixtures, snapshot/golden-file tests | QA, NLTK, SPCY, PIPE |

### Browser skills

| Skill | What it covers | Agents |
|---|---|---|
| Pyodide and WebAssembly | `loadPyodide`, `loadPackage("nltk")`, `micropip`, virtual filesystem, `unpackArchive`, version pinning | PYO, QA |
| Web Workers | Running Python off the main thread, message protocol, progress events | PYO, FE |
| Static frontend (HTML/CSS/JS) | No-framework or Vite build, fetching JSON, routing, forms | FE, UX |
| Data visualization | Chart.js (or similar) line/bar charts, sentiment color scales, highlighted text | UX, FE |
| Accessibility | Semantic HTML, keyboard use, color contrast, axe checks | UX, FE, QA |
| Browser performance | First-load cost of Pyodide, lazy loading, caching, Lighthouse | PYO, FE, NET, QA |
| End-to-end browser testing | Playwright against deploy previews | QA, FE |

### Netlify skills

| Skill | What it covers | Agents |
|---|---|---|
| Netlify build configuration | `netlify.toml`, build command, `publish`, `PYTHON_VERSION`, `runtime.txt` format | NET, PIPE |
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

**Single-owner skills:** dependency parsing (SPCY). If that agent is unavailable, the orchestrator should treat dependency features as optional for the release.
