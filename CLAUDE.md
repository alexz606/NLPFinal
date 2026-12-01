# Review Analyzer: NLP final project (NLTK + spaCy on Netlify)

A web app that analyzes movie reviews and shows **vocabulary richness and sentiment by section**, plus the **people, places, groups and noun phrases** mentioned. It uses **both NLTK and spaCy** and is deployed **only on Netlify**.

## Architecture (decided by the project lead)
- **Build time (Netlify build, Python 3.12):** NLTK and spaCy run over the review dataset (NLTK `movie_reviews` + `sentence_polarity`) and write static JSON to `site/data/`.
- **Browser:** a static site (HTML/CSS/ES modules + Chart.js) renders that JSON.
- **"Analyze your own review":** NLTK runs **live in the browser with Pyodide** in a module Web Worker. spaCy is build-time only (it has no WebAssembly build).
- **No outside servers, APIs, Netlify Functions or Edge Functions.**

## Hard rules for every agent
1. Read your knowledge folder first: `knowledge/<your-agent-name>/INDEX.md`, then the notes relevant to the task.
2. **Pin `nltk==3.9.4`** (= Pyodide 314.0.8's built-in nltk; nltk 3.10.x fails in Pyodide). Pyodide **314.0.8** from `https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs`. `spacy==3.8.18` + `en_core_web_sm` 3.8.0 (wheel URL). Change versions only together, with a passing parity test.
3. `pipeline/nltk_features.py` and `pipeline/sections.py` import **only the standard library and nltk**: they run in CPython and in Pyodide.
4. The JSON contract (`schema/`) changes only in one PR that updates schema, build, frontend, Pyodide output and tests.
5. User or review text goes into the DOM with `textContent`, never `innerHTML`.
6. Every dataset has a recorded license and credit. Both review datasets are CC BY 4.0 (Pang & Lee).
7. Verify before claiming: run it and quote the result. Never skip or loosen a test to get green.
8. End each task with a handoff note: **Done / Contract changes / How to verify / Open questions / Next owner**.

Earlier research docs (`docs/01`–`04`) assumed speeches/lyrics, nltk 3.10.4 and a classic worker. Where they conflict with this file or `knowledge/orchestrator/project-decisions.md`, those two win.

## The team (`.claude/agents/`)
| Agent | Name | Model | Owns |
|---|---|---|---|
| `orchestrator` | Olive | opus | Plan, delegation, merges, release go/no-go |
| `meta-agent` | Mira | opus | Agent prompts, skills, knowledge folders |
| `nltk-expert` | Nell | sonnet | `pipeline/nltk_features.py`: tokens, richness, collocations, VADER |
| `spacy-expert` | Spencer | sonnet | `pipeline/spacy_features.py`: entities, noun chunks, lemmas, dependencies |
| `dataset-curator` | Dana | haiku | `pipeline/dataset.py`, `pipeline/sections.py`, `data/corpus.json`, credits |
| `build-pipeline-engineer` | Piper | sonnet | `pipeline/build.py`, `schema/`, `site/data/` output |
| `pyodide-engineer` | Poppy | opus | `site/worker.mjs`, `site/pyodide-client.js`, `nltk_data.zip`, parity |
| `frontend-engineer` | Felix | sonnet | `site/` views, charts, worker wiring |
| `ux-dataviz-designer` | Uma | sonnet | `docs/design/`: wireframes, chart specs, labels |
| `netlify-deploy-engineer` | Nettie | haiku | `netlify.toml`, `requirements*.txt`, headers, previews |
| `qa-test-engineer` | Quinn | sonnet | `tests/`, `e2e/`, parity, a11y, performance, PR reviews |
| `evaluation-docs-analyst` | Evan | sonnet | `pipeline/evaluate.py` review, `docs/report.md`, README, About copy |

Details, personalities and per-agent skills: `docs/agent-brains.md`. Roles and the shared-skill matrix: `docs/expert-roster.md`.

## How the pieces fit
- **Agents:** `.claude/agents/<name>.md`. Frontmatter sets model, tools, `memory: project` and `skills:`.
- **Skills:** `.claude/skills/<skill>/SKILL.md` (35 skills, `user-invocable: false`). Concise standing rules, preloaded in full into each agent that lists them.
- **Knowledge:** `knowledge/<agent>/`. Longer notes condensed from official docs (nltk.org, spacy.io, pyodide.org, docs.netlify.com, MDN, Chart.js, W3C, pytest, Playwright, Claude Code docs) with source links and our verified results.
- **Memory:** `.claude/agent-memory/<agent>/MEMORY.md`, written by the agents as they learn.

## Running the team
```bash
claude --agent orchestrator
```
Or in any session: "Use the spacy-expert subagent to ..." / `@"qa-test-engineer (agent)" ...`.

## Interfaces and owners
| Interface | Owner | Consumers |
|---|---|---|
| `schema/*.schema.json` (data contract) | build-pipeline-engineer | frontend, pyodide, qa |
| `nltk_features.analyze(text) -> dict` | nltk-expert | build, pyodide, qa |
| `spacy_features.extract(doc) -> dict` | spacy-expert | build |
| `sections.split(text) -> list` | dataset-curator (+ nltk-expert) | nltk, spacy, pyodide |
| Worker messages `{id, type, ...}` | pyodide-engineer | frontend |

## Planned layout
```
pipeline/   dataset.py sections.py nltk_features.py spacy_features.py evaluate.py build.py
schema/     *.schema.json
site/       index.html app.js styles.css views/ worker.mjs pyodide-client.js
            data/ (generated)  py/ (copied)  pyodide/nltk_data.zip (generated)
tests/      pytest + golden + pyodide parity     e2e/  Playwright + axe
docs/       research, roster, agent-brains, design/, report.md
knowledge/  one folder per agent
```

## Commands (once the code exists)
```bash
pip install -r requirements-dev.txt
python -m nltk.downloader -d ./nltk_data punkt_tab stopwords vader_lexicon movie_reviews sentence_polarity
NLTK_DATA=./nltk_data python -m pipeline.build --out site/data
pytest -q
python -m http.server 8080 -d site
```
Don't commit generated files: `nltk_data/`, `site/data/`, `site/py/`, `site/pyodide/nltk_data.zip`.
