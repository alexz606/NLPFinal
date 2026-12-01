# Build plan: Speech & Lyrics Analyzer (M0 "contract first")

Owner: Olive (orchestrator). Status: **M0 contract, ready to launch.** Every agent reads this file before starting.

## 1. Scope and interpretation
- **App:** one static web app that analyzes **speeches and song lyrics** (plus a few sample movie reviews), showing sentiment and vocabulary richness **per section**, top words, key phrases, named people/places/groups, noun phrases and noun-chunk "aspects". Every panel is badged **NLTK**, **spaCy** or **spaCy + NLTK**.
- **Library (built in):** 5 inaugural addresses from NLTK `inaugural` (US government works, public domain): 1789 Washington, 1865 Lincoln, 1933 F. D. Roosevelt, 1961 Kennedy, 2009 Obama. 4 public-domain songs, typed from the well-known text, with a source note each: Amazing Grace (Newton, 1779), The Star-Spangled Banner (Key, 1814), America the Beautiful (Bates, 1911 text), Home on the Range (Higley, 1873; traditional). "Sample reviews" group: 4 `movie_reviews` (2 pos, 2 neg, CC BY 4.0).
- **Evaluation (About the model):** VADER on a balanced `movie_reviews` sample (100 pos + 100 neg, seed 42) = the headline. Full `movie_reviews` (2,000) and full `sentence_polarity` (10,662) are reported as reference (VADER only, about 8 s total, measured).
- **Runs where:** Netlify build (Python 3.13: NLTK + spaCy → static JSON) → static site on the Netlify CDN → "Analyze your own speech/lyrics" runs NLTK in Pyodide 314.0.8 (jsDelivr) in a module worker. spaCy is never in the browser; live results carry `"spacy": null`. No Functions, no servers, no outside APIs.
- **Resources page** (`#/resources`, linked in header and footer) lists every doc/dataset link, the repo https://github.com/alexz606/NLPFinal, the guide https://github.com/alexz606/NLPFinal/blob/main/docs/GUIDE.md and the README deploy section https://github.com/alexz606/NLPFinal#deploy-to-netlify.

### Contract changes vs CLAUDE.md (lead/meta-agent update CLAUDE.md, `knowledge/orchestrator/project-decisions.md` and agent prompts; no agent below edits them)
1. Domain is speeches + lyrics (+ sample reviews); `site/data/reviews/<id>.json` → `site/data/texts/<id>.json`.
2. `sections.split(text, kind)` (kind-aware) is owned by **nltk-expert** (dataset-curator reviews it), so NLTK work never waits on data work.
3. `spacy_features.extract(doc, sections)` takes the sections; `nltk_features.analyze(text, kind)`.
4. `PYTHON_VERSION = "3.13"`: the verified venv is Python 3.13.18; spaCy 3.8.18 and nltk 3.9.4 both run on it. (CLAUDE.md said 3.12.)
5. Eval is a separate command (`python -m pipeline.evaluate`), so `build.py` doesn't depend on it.
6. `inaugural` is added to the NLTK download list (never shipped to the browser).

### Rules for this run (all agents)
- `. .venv/bin/activate`, `export NLTK_DATA=$PWD/nltk_data`. Never `pip install` or `nltk.download` anything. Don't run `playwright install`.
- Touch **only** files you own (section 2). Need a change elsewhere? Write it under "Open questions" in your handoff.
- **Shared checkout:** only build-pipeline-engineer (T10) and qa (T14) write `site/data/`. Everyone else writes test output to their scratchpad or pytest `tmp_path`.
- Nobody commits or pushes; the lead does. End with the handoff note: Done / Contract changes / How to verify / Open questions / Next owner.
- JSON: `json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":"), allow_nan=False)`; compound 4 dp, other metrics 3 dp; lists in the order specified below.

## 2. File ownership (one owner per file)
| File(s) | Owner | Task |
|---|---|---|
| `data/corpus.json`, `data/lyrics/{amazing-grace,star-spangled-banner,america-the-beautiful,home-on-the-range}.txt`, `data/CREDITS.md` | dataset-curator | T1 |
| `pipeline/dataset.py`, `tests/test_dataset.py` | dataset-curator | T1 |
| `pipeline/__init__.py` (docstring only), `pipeline/sections.py`, `pipeline/nltk_features.py`, `tests/test_sections.py`, `tests/test_nltk_features.py` | nltk-expert | T2 |
| `pipeline/spacy_features.py`, `pipeline/entity_patterns.jsonl`, `tests/test_spacy_features.py` | spacy-expert | T3 |
| `schema/{index,text,eval,build_info}.schema.json`, `tests/fixtures/text_fixture.json`, `tests/fixtures/live_fixture.json`, `tests/fixtures/site_data/**`, `tests/test_schema_fixtures.py` | build-pipeline-engineer | T4 |
| `pipeline/build.py`, `tests/test_build.py` | build-pipeline-engineer | T10 |
| `docs/design/ui-spec.md` | ux-dataviz-designer | T5 |
| `netlify.toml`, `requirements.txt`, `requirements-dev.txt`, `.gitignore` | netlify-deploy-engineer | T6 |
| `pipeline/bundle_pyodide.py`, `site/worker.mjs`, `site/pyodide-client.js`, `tests/pyodide/{package.json,package-lock.json,smoke.mjs}` | pyodide-engineer | T7/T12 |
| `site/content/resources.json`, `site/content/about.json`, `docs/GUIDE.md` | evaluation-docs-analyst | T8 |
| `pipeline/evaluate.py`, `tests/test_evaluate.py` | evaluation-docs-analyst | T11 |
| `README.md`, `docs/report.md` | evaluation-docs-analyst | T15 |
| `site/index.html`, `site/app.js`, `site/styles.css`, `site/favicon.svg`, `site/views/{library,text,analyze,about,resources}.js`, `site/lib/{data,dom,charts,panels}.js` | frontend-engineer | T9 |
| `pytest.ini`, `tests/test_site_data.py`, `tests/test_parity.py`, `tests/fixtures/parity_inputs.json`, `tests/pyodide/parity.mjs`, `e2e/{package.json,package-lock.json,app.test.mjs,a11y.test.mjs,helpers.mjs}` | qa-test-engineer | T13/T14 |
| `docs/plan.md` | orchestrator | - |
| Generated, never committed: `site/data/**`, `site/py/**`, `site/pyodide/nltk_data.zip`, `node_modules/` | written by build/bundle commands | - |

## 3. Python interfaces
`pipeline/sections.py` and `pipeline/nltk_features.py` import **only stdlib + nltk** (plus `from . import sections`). Kinds: `"speech" | "lyrics" | "review"`.

### 3.1 `pipeline/sections.py` (nltk-expert)
```python
def normalize(text: str) -> str
    # "\r\n"/"\r" -> "\n"; strip trailing spaces per line; 3+ newlines -> 2; strip ends. Idempotent.
def split(text: str, kind: str) -> list[dict]
    # text MUST already be normalize()d; offsets index into it. Empty text -> [].
```
Rules (deterministic): blocks = text split on `"\n\n"`. Units: `speech`/`review` = Punkt sentences per block (`PunktTokenizer("english").span_tokenize`); `lyrics` = non-empty lines.
1. ≥ 2 blocks → one section per block. `rule` = `"stanzas"` (lyrics, label "Stanza N") or `"paragraphs"` (label "Paragraph N").
2. 1 block → `k = min(5, max(1, n_units // 3))` contiguous chunks; the first `n_units % k` chunks get one extra unit. `rule = "equal_chunks"`, label "Part N".

Sentence (unit) indexes are global, 0-based, in text order. Invariant: `text[s["char_start"]:s["char_end"]] == s["text"]` for sections and sentences.
```json
[{"index":0,"label":"Stanza 1","rule":"stanzas","char_start":0,"char_end":143,
  "sentences":[{"index":0,"char_start":0,"char_end":35,"text":"Amazing grace! How sweet the sound"},
               {"index":1,"char_start":36,"char_end":63,"text":"That saved a wretch like me!"}]}]
```

### 3.2 `pipeline/nltk_features.py` (nltk-expert)
```python
def analyze(text: str, kind: str) -> dict          # {"text": normalized, "sections": split(...), "nltk": {...}}
def sentiment_only(text: str, kind: str) -> dict   # the nltk["sentiment"] block, same code path (used by evaluate.py)
def lemma_richness(lemmas: list[str]) -> dict      # lemmas from spaCy; filters to lowercase alphabetic
```
`analyze` raises `ValueError("empty")` if the text has no alphabetic token. Words = `word_tokenize(sentence)` lowercased, kept if `isalpha()`. Richness keeps stopwords. Top words drop `stopwords.words("english")`, words of < 3 letters, and for `review` also `{"film","movie"}`. MATTR window 50; if n < 50 then `mattr = ttr` and `mattr_window = n`; n = 0 → all metrics `null`. VADER per sentence on original-case text; label: ≥ 0.05 positive, ≤ -0.05 negative, else neutral; section and document `compound_mean` = mean of sentence compounds. Collocations: `BigramCollocationFinder.from_words(all words)`, `apply_freq_filter(2)`, drop words < 3 letters or stopwords, top 10 by `likelihood_ratio`, sorted score desc then phrase asc.
`nltk` block (`lemma_richness` is `null` from `analyze`; build.py fills it):
```json
{"nltk_version":"3.9.4",
 "counts":{"n_sentences":52,"n_words":1366,"n_types":532},
 "sentiment":{"method":"vader_sentence_mean","compound_mean":0.1834,"label":"positive",
   "sentences":[{"index":0,"section":0,"compound":0.6705,"label":"positive"}],
   "sections":[{"index":0,"compound_mean":0.4215,"label":"positive","n_sentences":2,
                "pos_share":1.0,"neu_share":0.0,"neg_share":0.0}]},
 "richness":{"overall":{"n_words":1366,"n_types":532,"ttr":0.389,"root_ttr":14.394,"mattr":0.781,"mattr_window":50,"hapax_ratio":0.62},
   "sections":[{"index":0,"n_words":61,"n_types":45,"ttr":0.738,"root_ttr":5.762,"mattr":0.751,"mattr_window":50,"hapax_ratio":0.844}]},
 "top_words":[{"word":"world","count":8}],
 "section_top_words":[{"index":0,"words":[{"word":"freedom","count":2}]}],
 "collocations":[{"phrase":"fellow citizens","words":["fellow","citizens"],"count":3,"score":21.415}],
 "lemma_richness":{"n_lemmas":1370,"n_lemma_types":455,"ttr":0.332,"root_ttr":12.293,"mattr":0.742,"mattr_window":50}}
```
Lists: `top_words` 25, `section_top_words` 5 per section (count desc, word asc).

### 3.3 `pipeline/spacy_features.py` (spacy-expert, build time only)
```python
def load_nlp() -> "spacy.Language"   # en_core_web_sm + entity_ruler added before "ner", patterns from pipeline/entity_patterns.jsonl
def lemmas(doc) -> list[str]         # lowercase alphabetic token.lemma_, stopwords kept, punct/space dropped
def extract(doc, sections: list[dict]) -> dict   # doc = nlp(analyze(...)["text"]) so char offsets match sections
```
Groups: people = PERSON; places = GPE, LOC, FAC; groups = NORP, ORG. Entity key = lowercase, leading "the " removed; `text` = most frequent surface form; `label` = most frequent label; `source` = `"ruler"` if `ent.ent_id_` is set (every pattern has an `"id"`), else `"model"`. A span is in section `s` when `s.char_start <= start_char < s.char_end`. Noun phrases: `doc.noun_chunks`, drop pronoun roots, strip leading determiners/possessive pronouns, lowercase. Aspects: chunks whose root is NOUN/PROPN and that have ≥ 1 `amod` adjective child (plus `acomp` of a copular verb whose `nsubj` is the root); `aspect` = compound children + root lemma, lowercase; `phrase` = most frequent modifier + " " + aspect. Caps: 30 entities per group, 25 noun phrases, 20 aspects; sort count desc, then key asc. EntityRuler patterns (≥ 15): names/places the small model misses in our texts (e.g. "the Union", "the United States", "America", "Washington", "Lincoln", "Columbia", "Americans" as NORP). Keep only patterns you checked on our texts.
```json
{"spacy_version":"3.8.18","model":"en_core_web_sm","model_version":"3.8.0",
 "entities":{"people":[{"key":"abraham lincoln","text":"Abraham Lincoln","label":"PERSON","count":2,"sections":[0,3],"source":"ruler"}],
             "places":[{"key":"america","text":"America","label":"GPE","count":4,"sections":[1,2],"source":"model"}],
             "groups":[{"key":"americans","text":"Americans","label":"NORP","count":3,"sections":[2],"source":"model"}]},
 "noun_phrases":[{"text":"fellow citizens","count":3,"sections":[0,5]}],
 "aspects":[{"aspect":"grace","modifiers":[{"word":"amazing","count":3}],"phrase":"amazing grace","count":3,"sections":[0,5]}],
 "sections":[{"index":0,"people":1,"places":0,"groups":2,"noun_phrases":5}]}
```

### 3.4 `pipeline/dataset.py` + `data/corpus.json` (dataset-curator)
```python
def load_manifest(path: str = "data/corpus.json") -> dict
def load_library(manifest: dict | None = None) -> list[dict]   # manifest order; text = sections.normalize(raw)
    # [{"id","group","kind","title","author","year","label","text","source":{...}}]
def eval_reviews(subset: str = "sample", manifest: dict | None = None) -> list[dict]
    # "sample" = 100 pos + 100 neg via random.Random(seed) on sorted fileids; "full" = all 2000
    # [{"fileid":"neg/cv000_29416.txt","label":"neg","raw":<movie_reviews.raw>,"text":<detokenized>}] sorted by fileid
def eval_sentences() -> list[dict]       # all sentence_polarity: [{"text":"simplistic , silly and tedious .","label":"neg"}]
def detokenize_review(fileid: str) -> str  # TreebankWordDetokenizer per line, lines joined by " " (one paragraph)
```
`load_library` imports `sections.normalize`; until T2 lands, `import pipeline.sections` fails, so tests of `load_library` need T2. `eval_*` and the manifest don't. Ids match `^[a-z0-9-]+$`: `speech-1961-kennedy`, `song-amazing-grace`, `review-pos-cv000-29590`. Lyrics files: stanzas separated by one blank line, one sung line per line, no chorus markers, no repeats beyond the printed text.
```json
{"schema_version":"1.0.0",
 "groups":[{"id":"speeches","label":"Inaugural addresses"},{"id":"songs","label":"Public-domain songs"},{"id":"reviews","label":"Sample reviews"}],
 "texts":[
  {"id":"speech-1961-kennedy","group":"speeches","kind":"speech","title":"Inaugural Address","author":"John F. Kennedy","year":1961,"label":null,
   "source":{"type":"nltk","corpus":"inaugural","fileid":"1961-Kennedy.txt","license":"Public domain (US government work, 17 U.S.C. § 105)",
             "credit":"NLTK inaugural corpus","url":"https://www.nltk.org/nltk_data/","note":null}},
  {"id":"song-amazing-grace","group":"songs","kind":"lyrics","title":"Amazing Grace","author":"John Newton","year":1779,"label":null,
   "source":{"type":"file","path":"data/lyrics/amazing-grace.txt","license":"Public domain (published 1779)",
             "credit":"Words by John Newton, Olney Hymns (1779)","url":null,"note":"Six stanzas of the 1779 text; typed from the standard public-domain text."}},
  {"id":"review-pos-cv000-29590","group":"reviews","kind":"review","title":"Movie review pos/cv000_29590","author":null,"year":null,"label":"pos",
   "source":{"type":"nltk","corpus":"movie_reviews","fileid":"pos/cv000_29590.txt","license":"CC BY 4.0",
             "credit":"Pang & Lee (2004), Cornell movie review data v2.0","url":"https://www.cs.cornell.edu/people/pabo/movie-review-data/","note":"Lowercased, tokenized in the source; detokenized for display."}}],
 "eval":{"movie_reviews":{"n_per_label":100,"seed":42},"sentence_polarity":{"subset":"full"}},
 "datasets":[{"id":"inaugural","name":"NLTK Inaugural Address Corpus","license":"Public domain","citation":"...","url":"https://www.nltk.org/nltk_data/"},
             {"id":"movie_reviews","license":"CC BY 4.0","citation":"Pang, B. & Lee, L. (2004) ...","url":"..."},
             {"id":"sentence_polarity","license":"CC BY 4.0","citation":"Pang, B. & Lee, L. (2005) ...","url":"..."}]}
```
Only put URLs you have verified; otherwise `null` plus a text citation.

### 3.5 `pipeline/build.py` (build-pipeline-engineer)
`python -m pipeline.build --out site/data [--manifest data/corpus.json] [--only ID]`. For each library text: `r = analyze(text, kind)`; `doc = nlp(r["text"])`; `r["nltk"]["lemma_richness"] = lemma_richness(lemmas(doc))`; `spacy = extract(doc, r["sections"])`; write `texts/<id>.json`; then `index.json`, `build_info.json`. Validates every file with `jsonschema` (fails non-zero), prints a size report, enforces budgets: `index.json` ≤ 100 KB, each text ≤ 80 KB, `site/data` ≤ 5 MB. Deletes/rewrites only `texts/`, `index.json`, `build_info.json`; **never touches `eval.json`**. Byte-identical across runs except `build_info.git_sha`.

### 3.6 `pipeline/evaluate.py` (evaluation-docs-analyst)
`python -m pipeline.evaluate --out site/data/eval.json` → `evaluate(manifest=None) -> dict` (validated against `schema/eval.schema.json`). Prediction = `"pos"` if score ≥ threshold else `"neg"`. Methods: `document` (VADER compound of `raw`, threshold 0.0), `sentence_mean` (`sentiment_only(text,"review")["compound_mean"]`, threshold 0.1: the app's method), `sentence` (sentence_polarity, threshold 0.0). Metrics via `nltk.metrics` (`accuracy`, `precision`, `recall`, `f_measure`). Baselines to reproduce (full set): document 0.635, sentence_polarity 0.612 (exact to 3 dp); sentence_mean within ±0.02 of 0.679.

### 3.7 `pipeline/bundle_pyodide.py` (pyodide-engineer)
`python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site` writes `site/pyodide/nltk_data.zip` (entries under `nltk_data/`: `tokenizers/punkt_tab/english/**`, `corpora/stopwords/english`, `sentiment/vader_lexicon.zip`; sorted, date 1980-01-01, deterministic, ≤ 1 MB) and copies `pipeline/{__init__,sections,nltk_features}.py` to `site/py/pipeline/`.

## 4. JSON contract (`site/data/`, schema in `schema/`, JSON Schema 2020-12, `additionalProperties: false`, `schema_version` "1.0.0")
**`index.json`**
```json
{"schema_version":"1.0.0",
 "groups":[{"id":"speeches","label":"Inaugural addresses"},{"id":"songs","label":"Public-domain songs"},{"id":"reviews","label":"Sample reviews"}],
 "texts":[{"id":"speech-1961-kennedy","group":"speeches","kind":"speech","title":"Inaugural Address","author":"John F. Kennedy","year":1961,
           "label":null,"n_words":1366,"n_sentences":52,"n_sections":27,"compound_mean":0.1834,"sentiment_label":"positive","mattr":0.781,"n_entities":24}]}
```
**`texts/<id>.json`** = `{"schema_version","id","group","kind","title","author","year","label","source", "text", "sections", "nltk", "spacy"}`; `source` as in corpus.json minus `type/corpus/fileid/path`, i.e. `{"license","credit","url","note"}`; `sections`, `nltk`, `spacy` exactly as in 3.1-3.3. `author`, `year`, `label`, `source.url`, `source.note` may be `null`.
**Live result (browser)** = same shape, validated by the same `text.schema.json`: `"id":"live","group":"live","title":"Your text","author":null,"year":null,"label":null,"source":null,"nltk":{... "lemma_richness":null},"spacy":null`.
**`eval.json`**
```json
{"schema_version":"1.0.0","nltk_version":"3.9.4","headline":"reviews_sample_sentence_mean",
 "datasets":[{"id":"movie_reviews","name":"...","license":"CC BY 4.0","citation":"...","url":"..."}],
 "results":[{"id":"reviews_sample_sentence_mean","dataset":"movie_reviews","subset":"sample","n":200,"unit":"document",
             "method":"sentence_mean","description":"Mean of per-sentence VADER compound (what the app shows)","threshold":0.1,
             "accuracy":0.675,"per_label":{"neg":{"precision":0.71,"recall":0.59,"f1":0.645},"pos":{"precision":0.65,"recall":0.76,"f1":0.701}},
             "confusion":{"labels":["neg","pos"],"matrix":[[59,41],[24,76]]}}],
 "errors":[{"fileid":"neg/cv012_29411.txt","gold":"neg","predicted":"pos","score":0.2113,"snippet":"first 200 characters ..."}]}
```
`results` ids, in order: `reviews_sample_document`, `reviews_sample_sentence_mean`, `reviews_full_document`, `reviews_full_sentence_mean`, `sentence_polarity_full`. Confusion rows = gold, columns = predicted. `errors` ≤ 8 from the sample, sorted by fileid.
**`build_info.json`**: `{"schema_version":"1.0.0","python":"3.13.18","nltk":"3.9.4","spacy":"3.8.18","model":"en_core_web_sm 3.8.0","pyodide":"314.0.8","chartjs":"4.6.1","git_sha":"<$COMMIT_REF or git rev-parse --short HEAD or 'unknown'>","n_texts":13}`.
**Fixtures (T4, first thing T4 writes):** `tests/fixtures/text_fixture.json` (Kennedy-like speech, full shape, ≥ 3 sections), `tests/fixtures/live_fixture.json` (spacy null), `tests/fixtures/site_data/{index.json, texts/<3 ids: speech, lyrics, review>.json, eval.json, build_info.json}`. Hand-written but schema-valid and realistic; `text_fixture.json` = the speech one.

## 5. Worker protocol (`site/worker.mjs`, module worker; owner pyodide-engineer)
Main → worker: `{id, type:"init"}`, `{id, type:"analyze", text, kind}`. Worker → main: `{id, type:"progress", stage:"pyodide"|"nltk"|"data"|"module"|"analyze", pct:0-100, message}`, `{id, type:"ready", versions:{pyodide:"314.0.8", python:"3.14.x", nltk:"3.9.4"}}`, `{id, type:"result", data:<live result>}`, `{id, type:"error", code:"wasm_unsupported"|"load_failed"|"empty"|"too_long"|"python_error", message}`. `analyze` implies `init`. One request at a time (queue). Max 20,000 characters (checked in the client and the worker). Python glue: `json.dumps({**LIVE_META, **analyze(text, kind), "spacy": None}, sort_keys=True)`, then `JSON.parse` in JS, so numbers equal CPython. Loads `https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs`, `loadPackage("nltk")`, `fetch(new URL("./pyodide/nltk_data.zip", import.meta.url))` → `unpackArchive(..., "zip", {extractDir:"/home/pyodide"})`, `nltk.data.path.insert(0,"/home/pyodide/nltk_data")`, writes `./py/pipeline/*.py` to `/home/pyodide/pipeline/`.
`site/pyodide-client.js` exports: `MAX_CHARS = 20000`; `isSupported(): boolean`; `warmUp(onProgress?) -> Promise<versions>`; `analyzeText(text, kind, onProgress?) -> Promise<liveResult>` (rejects with `Error` having `.code`). The worker is created lazily (first `warmUp`/`analyzeText`), one per page. All URLs relative.

## 6. Site structure (frontend-engineer; design from ux-dataviz-designer)
- Views and hash routes: Library `#/` · Text detail `#/text/<id>` · Analyze your own `#/analyze` · About the model `#/about` · Resources `#/resources` · anything else → not-found message. Header nav = those 4 + Library; footer = GitHub repo, Guide, Resources, data credits.
- Files: `site/index.html` (shell, `<script src="https://cdn.jsdelivr.net/npm/chart.js@4.6.1/dist/chart.umd.min.js" defer>` before `<script type="module" src="app.js">`), `app.js` (router), `views/*.js` (one per view), `lib/data.js` (fetch with base), `lib/dom.js` (safe element helpers, `textContent` only), `lib/charts.js` (Chart.js wrappers; if `window.Chart` is missing, render the data table only), `lib/panels.js` (shared result panels used by Text detail **and** Analyze, so live and built results render identically).
- Data base URL: `data/` by default; `?data=<relative path ending in />` overrides it (reject values with `:` or a leading `/`) so dev/e2e can serve the repo root and open `/site/?data=../tests/fixtures/site_data/#/`.
- Badges: every panel root has `data-source="nltk"|"spacy"|"nltk+spacy"` and a visible badge `<span class="badge badge-nltk">NLTK</span>` / `badge-spacy` / both. Analyze view shows a spaCy panel `data-testid="spacy-unavailable"`: "spaCy runs only at build time, so people, places and noun phrases aren't available for your own text."
- Content: Resources renders `site/content/resources.json` `{"groups":[{"title","links":[{"label","url","note"}]}]}`; About renders `site/content/about.json` `{"sections":[{"id","heading","paragraphs":[string]}]}` plus tables built from `eval.json`.
- **`data-testid` contract (QA relies on it):** `nav-library nav-analyze nav-about nav-resources library-group-<groupId> text-card-<id> text-title section-sentiment-chart section-richness-chart top-words collocations sentence-text lemma-richness entities-people entities-places entities-groups noun-phrases aspects analyze-input analyze-kind analyze-submit analyze-status analyze-results analyze-error spacy-unavailable eval-table confusion-matrix resources-list footer-repo-link footer-guide-link not-found`. Each chart container also holds a `<table>` with the same numbers (accessible + offline fallback).
- UX spec (`docs/design/ui-spec.md`) defines: wireframes per view, chart specs (sentiment by section: bar, y fixed -1..1, diverging colors; richness by section: bar/line, MATTR, y 0..1; top words: horizontal bar), color tokens as CSS custom properties with contrast ≥ 4.5:1 (light + dark), badge colors (NLTK vs spaCy distinct, not just by color: text label), plain-language labels + one-line tooltip text for every metric, empty states (no people/places), loading/progress copy for Pyodide first load (several MB).

## 7. Dependency graph and launch waves
```
T1 curator ─┐            T2 nltk ──┬─────────────► T11 eval.py ──┐
T3 spacy ───┼──► T10 build.py ◄────┘              T12 pyodide B ─┤
T4 schema+fixtures ─┬─► T10        T7 pyodide A ─► T12           ├─► T14 QA full run ─► T15 docs ─► Wave 4 peer review
                    ├─► T9 frontend ◄── T5 ux                    │
                    └─► T13 QA tests ◄── T7 (tests/pyodide/package.json)
T6 netlify, T8 content+guide: no deps
```
**Wave 1 (start now, 8 in parallel):** T1 dataset-curator · T2 nltk-expert · T3 spacy-expert · T4 build-pipeline-engineer (schema + fixtures; fixtures first) · T5 ux-dataviz-designer · T6 netlify-deploy-engineer · T7 pyodide-engineer A (bundler, worker, client, Node smoke with nltk + VADER only) · T8 evaluation-docs-analyst A (resources.json, about.json, GUIDE.md draft).
**Wave 2 (each starts when its files exist):**
- T9 frontend-engineer ← `tests/fixtures/site_data/index.json` (T4) + `docs/design/ui-spec.md` (T5) + `site/pyodide-client.js` (T7).
- T10 build-pipeline-engineer B ← `pipeline/dataset.py` (T1), `pipeline/nltk_features.py` (T2), `pipeline/spacy_features.py` (T3), `schema/text.schema.json` (T4).
- T11 evaluation-docs-analyst B ← `pipeline/dataset.py` (T1) + `pipeline/nltk_features.py` (T2) + `schema/eval.schema.json` (T4). Output to scratchpad, not `site/data/`.
- T12 pyodide-engineer B ← `pipeline/nltk_features.py` (T2): live analyze end to end, worker errors, Node smoke equals CPython.
- T13 qa-test-engineer A ← `schema/*` (T4) + `tests/pyodide/package.json` (T7): `pytest.ini`, `test_site_data.py`, `test_parity.py` + `parity.mjs`, `parity_inputs.json`, e2e specs on the testid contract (run against fixtures once T9 lands).
**Wave 3:** T14 qa-test-engineer B ← T9-T13 done: run section 8 end to end, file bugs per owner. T15 evaluation-docs-analyst C ← T14's green build: README (heading exactly "Deploy to Netlify"), final `docs/GUIDE.md`, `docs/report.md` with numbers from the real `eval.json`.
**Wave 4 (peer review, 5 pairs in parallel, read-only; findings go in the handoff, owners fix):** nltk-expert ↔ pyodide-engineer (portability, parity) · spacy-expert ↔ build-pipeline-engineer (spaCy usage, schema fit) · frontend-engineer ↔ ux-dataviz-designer (spec, badges, a11y) · netlify-deploy-engineer ↔ qa-test-engineer (netlify.toml vs local sequence, test coverage) · dataset-curator ↔ evaluation-docs-analyst (licenses, credits, Resources links, eval sample).

## 8. Acceptance checks (run from `/home/user/NLPFinal` with `. .venv/bin/activate && export NLTK_DATA=$PWD/nltk_data`)
- **T1 curator:** `python -m pytest tests/test_dataset.py -q` passes; `python -c "import json;m=json.load(open('data/corpus.json'));from collections import Counter;print(Counter(t['group'] for t in m['texts']))"` → speeches 5, songs 4, reviews 4; every lyrics file has ≥ 2 blank-line stanzas; `python -c "from pipeline.dataset import eval_reviews;s=eval_reviews();print(len(s),sum(r['label']=='pos' for r in s))"` → `200 100`, same output twice. After T2: `load_library()` returns 13 texts with non-empty `text`.
- **T2 nltk:** `python -m pytest tests/test_sections.py tests/test_nltk_features.py -q` passes (offset invariant, chunk formula, lyrics lines, empty text, MATTR < 50 words, labels thresholds); `grep -hE '^(import|from) ' pipeline/sections.py pipeline/nltk_features.py` shows only stdlib, `nltk`, `from . import sections`; `python -c "from pipeline.nltk_features import analyze;from nltk.corpus import inaugural;import time;t=time.time();r=analyze(inaugural.raw('2009-Obama.txt'),'speech');print(len(r['sections']),r['nltk']['sentiment']['compound_mean'],round(time.time()-t,2))"` → 36 sections, < 2 s.
- **T3 spacy:** `python -m pytest tests/test_spacy_features.py -q` passes (section mapping, pronoun filter, aspect "amazing grace", a ruler entity with `source:"ruler"`, caps and sort order); a Kennedy demo prints non-empty people, places, groups, noun_phrases, aspects.
- **T4 schema:** `python -m pytest tests/test_schema_fixtures.py -q` validates every fixture (incl. live with `spacy: null`) and rejects a mutated copy (extra key, missing `nltk`).
- **T5 ux:** `docs/design/ui-spec.md` has a section per view, per chart and badges, a color-token table with measured contrast ratios, and a label/tooltip table covering every metric in section 3.2-3.3.
- **T6 netlify:** `python -c "import tomllib;print(tomllib.load(open('netlify.toml','rb'))['build'])"` shows `publish="site"`, the command below and `PYTHON_VERSION="3.13"`; `python -c "import importlib.metadata as m;print([m.version(p) for p in ('nltk','spacy','en_core_web_sm','jsonschema')])"` matches `requirements.txt` pins (nltk 3.9.4, spacy 3.8.18, model wheel URL 3.8.0, jsonschema 4.26.0; dev adds pytest 9.2.0). Build command: `python -m nltk.downloader -d ./nltk_data punkt_tab stopwords vader_lexicon movie_reviews sentence_polarity inaugural && export NLTK_DATA=$PWD/nltk_data && python -m pipeline.build --out site/data && python -m pipeline.evaluate --out site/data/eval.json && python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site`. Headers: cache for `/pyodide/*`, `X-Content-Type-Options: nosniff`.
- **T7/T12 pyodide:** run the bundler twice → identical `sha256sum site/pyodide/nltk_data.zip`, size ≤ 1 MB; `cd tests/pyodide && npm ci && node smoke.mjs` prints versions and VADER `0.6369` for "I love this."; T12: `node smoke.mjs --analyze` prints a live result that validates against `schema/text.schema.json` and equals CPython's `analyze` for the same text.
- **T8 content:** both JSON files parse; resources include nltk.org, VADER (nltk howto + Hutto & Gilbert 2014), spacy.io (+ models, EntityRuler), pyodide.org, chartjs.org, docs.netlify.com, Pang & Lee data page, NLTK data page, the repo, GUIDE.md and README deploy links; all `https://`.
- **T9 frontend:** `python -m http.server 8000` (repo root) and Playwright script in your scratchpad visits `/site/?data=../tests/fixtures/site_data/#/`, `#/text/<each fixture id>`, `#/about`, `#/resources`, `#/analyze`, `#/nope`: every testid for that view exists, zero console errors, screenshots attached. User text only via `textContent` (`grep -n innerHTML site -r` → none).
- **T10 build:** `python -m pipeline.build --out site/data` exits 0, prints size report; `python -m pytest tests/test_build.py -q`; run twice and `sha256sum site/data/index.json site/data/texts/*.json` identical.
- **T11 eval:** `python -m pipeline.evaluate --out <scratchpad>/eval.json` validates; full document 0.635, sentence_polarity 0.612, full sentence_mean 0.679 ± 0.02; `python -m pytest tests/test_evaluate.py -q`.
- **T13/T14 QA:** everything below green; CDN-dependent tests (parity, live e2e) skip with a reason only when `OFFLINE=1`.

### Full local build (T14; offline except the CDN-dependent tests)
```bash
cd /home/user/NLPFinal && . .venv/bin/activate && export NLTK_DATA=$PWD/nltk_data
python -m pipeline.build --out site/data
python -m pipeline.evaluate --out site/data/eval.json
python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site     # zip + copy site/py/pipeline/*.py
python -m pytest tests -q
(cd tests/pyodide && npm ci) && (cd e2e && npm ci)                        # once; uses the npm cache/registry
python -m http.server 8080 -d site > /dev/null 2>&1 & SERVER=$!
BASE_URL=http://localhost:8080/ node --test e2e/
kill $SERVER
```
Milestone M1-M4 is done when this sequence is green, the Wave 4 reviews have no blocking findings, and the lead's Netlify deploy preview builds with `netlify.toml`.
