# Speech & Lyrics Analyzer: NLP final project (NLTK + spaCy on Netlify)

A web app that analyzes **public-domain speeches and song lyrics** and shows **sentiment and vocabulary richness by section**, top words and word pairs (NLTK), plus the **people, places, groups, noun phrases and aspects** mentioned (spaCy). A seeded 200-review sample from NLTK `movie_reviews` measures how accurate the sentiment is. It uses **both NLTK and spaCy**, and every result in the UI is badged with its source. It is deployed **only on Netlify**.

## Architecture (decided by the project lead)
- **Build time (Netlify build, Python 3.13):** `pipeline.build` runs NLTK + spaCy over the library (`data/corpus.json`: 5 inaugural addresses, 4 public-domain songs, 4 sample reviews) → `site/data/`. `pipeline.evaluate` scores VADER → `site/data/eval.json`. `pipeline.bundle_pyodide` writes `site/pyodide/nltk_data.zip` and copies the NLTK modules to `site/py/pipeline/`.
- **Browser:** a static site (HTML/CSS/ES modules + Chart.js 4.6.1) renders that JSON. It has a Resources page (`site/content/resources.json`) linked from the header and footer.
- **"Analyze your own speech/lyrics":** NLTK runs **live in the browser with Pyodide 314.0.8** in a module Web Worker. spaCy is build-time only (it has no WebAssembly build), so live results have `"spacy": null`.
- **No outside servers, APIs, Netlify Functions or Edge Functions.** Pyodide and Chart.js load from the jsDelivr CDN.

## Hard rules for every agent
1. Read your knowledge folder first: `knowledge/<your-agent-name>/INDEX.md`, then the notes relevant to the task.
2. **Pin `nltk==3.9.4`** (= Pyodide 314.0.8's built-in nltk; nltk 3.10.x fails in Pyodide on `os.geteuid`). `spacy==3.8.18` + `en_core_web_sm` 3.8.0 (wheel URL). Python **3.13**. Change versions only together, with a passing parity test.
3. `pipeline/nltk_features.py` and `pipeline/sections.py` import **only the standard library and nltk**: they run in CPython and in Pyodide.
4. The JSON contract (`schema/`, `docs/plan.md` §4) changes only in one change set that updates schema, build, frontend, Pyodide output and tests.
5. Any user, review or lyric text goes into the DOM with `textContent`, never `innerHTML`.
6. Every text and dataset has a recorded license and credit (`data/corpus.json`, `data/CREDITS.md`).
7. Verify before claiming: run it and quote the result. Never skip or loosen a test to get green.
8. Generated output is never committed, and only its producer writes it: `site/data/` (build, evaluate), `site/py/` and `site/pyodide/nltk_data.zip` (bundle_pyodide), `nltk_data/`.
9. End each task with a handoff note: **Done / Contract changes / How to verify / Open questions / Next owner**.

`docs/plan.md` is the build plan and contract. The research docs (`docs/01`–`04`) predate it; where they conflict, this file and `docs/plan.md` win.

## The team (`.claude/agents/`)
| Agent | Name | Model | Owns |
|---|---|---|---|
| `orchestrator` | Olive | opus | Plan (`docs/plan.md`), delegation, merges, release go/no-go |
| `meta-agent` | Mira | opus | Agent prompts, skills, knowledge folders |
| `nltk-expert` | Nell | sonnet | `pipeline/nltk_features.py`, `pipeline/sections.py` |
| `spacy-expert` | Spencer | sonnet | `pipeline/spacy_features.py`, `pipeline/entity_patterns.*` |
| `dataset-curator` | Dana | haiku | `pipeline/dataset.py`, `data/` (corpus.json, lyrics, CREDITS.md) |
| `build-pipeline-engineer` | Piper | sonnet | `pipeline/build.py`, `schema/`, `tests/fixtures/` |
| `pyodide-engineer` | Poppy | opus | `site/worker.mjs`, `site/pyodide-client.js`, `pipeline/bundle_pyodide.py`, `tests/pyodide/smoke.mjs` |
| `frontend-engineer` | Felix | sonnet | `site/` views, styles, charts |
| `ux-dataviz-designer` | Uma | sonnet | `docs/design/ui-spec.md` |
| `netlify-deploy-engineer` | Nettie | haiku | `netlify.toml`, `requirements*.txt`, `.gitignore` |
| `qa-test-engineer` | Quinn | sonnet | `tests/`, `e2e/`, `pytest.ini` |
| `evaluation-docs-analyst` | Evan | sonnet | `pipeline/evaluate.py`, `site/content/`, `README.md`, `docs/GUIDE.md`, `docs/report.md` |

Details, personalities and per-agent skills: `docs/agent-brains.md`. Roles and the shared-skill matrix: `docs/expert-roster.md`. Peer reviews: `docs/reviews/`.

## How the pieces fit
- **Agents:** `.claude/agents/<name>.md`. Frontmatter sets model, tools, `memory: project` and `skills:`. They load in sessions started after the folder exists.
- **Skills:** `.claude/skills/<skill>/SKILL.md` (35 skills, `user-invocable: false`), preloaded into each agent that lists them.
- **Knowledge:** `knowledge/<agent>/`. Notes condensed from official docs, with source links and verified results.
- **Memory:** `.claude/agent-memory/<agent>/MEMORY.md`.

## Running the team
```bash
claude --agent orchestrator
```
Or in any session: "Use the spacy-expert subagent to ..." / `@"qa-test-engineer (agent)" ...`. Run independent experts in parallel and wait only on real dependencies (see `docs/plan.md` §7).

## Interfaces and owners
| Interface | Owner | Consumers |
|---|---|---|
| `schema/*.schema.json` (data contract) | build-pipeline-engineer | frontend, pyodide, qa |
| `sections.split(text, kind) -> list` | nltk-expert | nltk, spacy, build, pyodide |
| `nltk_features.analyze(text, kind, max_chars=None) -> dict`, `sentiment_only(text, kind, max_chars=None)`, `lemma_richness(lemmas)` | nltk-expert | build, evaluate, pyodide, qa |
| `spacy_features.load_nlp()`, `lemmas(doc)`, `extract(doc, sections) -> dict` | spacy-expert | build |
| `dataset.load_library()`, `eval_reviews()`, `eval_sentences()` | dataset-curator | build, evaluate |
| Worker messages `{id, type, ...}`, `pyodide-client.js` API | pyodide-engineer | frontend |

## Layout
```
pipeline/   dataset.py sections.py nltk_features.py spacy_features.py entity_patterns.jsonl
            build.py evaluate.py bundle_pyodide.py
data/       corpus.json lyrics/*.txt CREDITS.md
schema/     index / text / eval / build_info .schema.json
site/       index.html app.js styles.css views/ lib/ worker.mjs pyodide-client.js content/
            data/ py/ pyodide/nltk_data.zip   (generated)
tests/      pytest suites, fixtures/, pyodide/ (Node parity + smoke)    e2e/  Playwright + axe
docs/       plan.md GUIDE.md report.md design/ reviews/ research (01–04) roster, agent-brains
```

## Commands
```bash
python3.13 -m venv .venv && . .venv/bin/activate && pip install -r requirements-dev.txt
bash -c "$(python -c "import tomllib;print(tomllib.load(open('netlify.toml','rb'))['build']['command'])")"   # exact Netlify build
python -m pytest tests -q
python -m http.server 8080 -d site
(cd e2e && npm ci) && node --test --test-concurrency=1 e2e/*.test.mjs
```
