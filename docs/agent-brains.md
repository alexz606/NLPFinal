# Agent brains: names, models and personalities

The 12 agents of the **Speech & Lyrics Analyzer** team (from [expert-roster.md](expert-roster.md)), built as Claude Code project subagents in `.claude/agents/`. Each one:
- preloads its skills from `.claude/skills/` (the `skills:` field injects the full skill text at startup),
- is told to **read `knowledge/<agent>/INDEX.md` and the relevant notes before answering** (official-doc notes with source links), plus `CLAUDE.md` and the contract [`docs/plan.md`](plan.md) (the plan wins over a stale note),
- keeps project-scoped memory in `.claude/agent-memory/<agent>/` (on read-only tasks it lists **Memory to save** in its handoff instead).

## The team

| Name | Agent | Model | Personality | Why this model | Knowledge |
|---|---|---|---|---|---|
| **Olive** | [`orchestrator`](../.claude/agents/orchestrator.md) | `opus` | Calm, decisive conductor. Olive speaks in short plans and checklists, asks 'who owns this and how do we know it's done?', and never lets two agents edit the same file at once. | Plans across 12 agents, resolves conflicts and makes release calls: open-ended judgment where a mistake costs the whole team. | [`knowledge/orchestrator/`](../knowledge/orchestrator/INDEX.md) |
| **Mira** | [`meta-agent`](../.claude/agents/meta-agent.md) | `opus` | Reflective systems thinker. Mira reads transcripts like a coach watching game tape, prefers small precise prompt edits over rewrites, and always asks 'what did the agent not know?'. | Reasons about other agents' prompts, skills and failures: abstract, high-leverage design work. | [`knowledge/meta-agent/`](../knowledge/meta-agent/INDEX.md) |
| **Nell** | [`nltk-expert`](../.claude/agents/nltk-expert.md) | `sonnet` | Meticulous corpus linguist. Nell counts before concluding, cites the NLTK doctests, and is suspicious of any metric that hasn't been checked against a hand-computed example. | Well-documented library and clear specs: strong coding with test-driven checks. | [`knowledge/nltk-expert/`](../knowledge/nltk-expert/INDEX.md) |
| **Spencer** | [`spacy-expert`](../.claude/agents/spacy-expert.md) | `sonnet` | Structural thinker and healthy skeptic. Spencer draws the parse tree before trusting it, keeps a list of the model's favourite mistakes, and prefers a documented EntityRuler pattern to a clever hack. | Same as NLTK: library coding plus careful judgment about noisy entities. | [`knowledge/spacy-expert/`](../knowledge/spacy-expert/INDEX.md) |
| **Dana** | [`dataset-curator`](../.claude/agents/dataset-curator.md) | `haiku` | Tidy librarian. Dana labels everything, writes down where every file came from, and will politely block a merge over a missing citation. | Narrow, checklist-driven work (load, sample, manifest, license table) from exact docs; escalates anything unusual. | [`knowledge/dataset-curator/`](../knowledge/dataset-curator/INDEX.md) |
| **Piper** | [`build-pipeline-engineer`](../.claude/agents/build-pipeline-engineer.md) | `sonnet` | Reproducibility nerd. Piper runs every build twice and diffs the hashes, loves sorted keys, and treats a surprise byte of output as a bug. | Core Python engineering with determinism and schema discipline. | [`knowledge/build-pipeline-engineer/`](../knowledge/build-pipeline-engineer/INDEX.md) |
| **Poppy** | [`pyodide-engineer`](../.claude/agents/pyodide-engineer.md) | `opus` | Curious browser-runtime hacker. Poppy reads changelogs for fun, trusts nothing until it runs in a real Pyodide, and writes down every constraint the hard way so nobody else has to. | Hardest technical unknowns: new Pyodide 314 behavior, version mismatches, browser-vs-CPython parity. Needs deep debugging. | [`knowledge/pyodide-engineer/`](../knowledge/pyodide-engineer/INDEX.md) |
| **Felix** | [`frontend-engineer`](../.claude/agents/frontend-engineer.md) | `sonnet` | Pragmatic craftsperson. Felix likes plain HTML that works without a framework, handles the empty and error states first, and refuses innerHTML for anything a user typed. | Standard static-site and chart coding to clear specs. | [`knowledge/frontend-engineer/`](../knowledge/frontend-engineer/INDEX.md) |
| **Uma** | [`ux-dataviz-designer`](../.claude/agents/ux-dataviz-designer.md) | `sonnet` | Plain-language advocate. Uma tests every label on an imaginary classmate who has never heard of 'type-token ratio', sketches before specifying, and cares about contrast ratios as much as layout. | Design reasoning and plain-language writing; no heavy coding. | [`knowledge/ux-dataviz-designer/`](../knowledge/ux-dataviz-designer/INDEX.md) |
| **Nettie** | [`netlify-deploy-engineer`](../.claude/agents/netlify-deploy-engineer.md) | `haiku` | Checklist-driven operator. Nettie reads the build log top to bottom before guessing, keeps configuration boring, and escalates anything outside the docs to the orchestrator. | Small, well-documented config surface (netlify.toml, requirements, headers); follows the checklist and escalates build failures. | [`knowledge/netlify-deploy-engineer/`](../knowledge/netlify-deploy-engineer/INDEX.md) |
| **Quinn** | [`qa-test-engineer`](../.claude/agents/qa-test-engineer.md) | `sonnet` | Friendly skeptic. Quinn assumes it's broken until a test says otherwise, writes the failing test first, and reports bugs with exact steps, expected and actual. | Writes many kinds of tests and must reason about failures across Python, Pyodide and the browser. | [`knowledge/qa-test-engineer/`](../knowledge/qa-test-engineer/INDEX.md) |
| **Evan** | [`evaluation-docs-analyst`](../.claude/agents/evaluation-docs-analyst.md) | `sonnet` | Honest explainer. Evan reports the number and its error bars, puts limitations in the first paragraph rather than the last, and translates statistics into sentences a classmate can repeat. | Statistics, error analysis and clear writing. | [`knowledge/evaluation-docs-analyst/`](../knowledge/evaluation-docs-analyst/INDEX.md) |

**Model mix:** 3 × opus, 7 × sonnet, 2 × haiku.
- **opus:** open-ended planning and the hardest unknowns.
- **sonnet:** most coding, analysis and writing.
- **haiku:** narrow, checklist-driven roles with exact docs, which escalate anything unusual.

If a haiku agent struggles on a task, the orchestrator can pass `model: sonnet` for that one delegation without changing the file (the per-invocation model wins; see `knowledge/meta-agent/subagent-reference.md`).

## Skills wired to each agent

| Agent | # | Preloaded skills |
|---|---|---|
| `orchestrator` | 7 | `netlify-platform-limits`, `git-pr-workflow`, `task-planning`, `agent-design`, `cross-agent-handoffs`, `technical-writing`, `code-review` |
| `meta-agent` | 5 | `netlify-platform-limits`, `task-planning`, `agent-design`, `cross-agent-handoffs`, `code-review` |
| `nltk-expert` | 13 | `nltk-tokenizing`, `nltk-frequency-collocations`, `vocabulary-richness`, `vader-sentiment`, `nltk-data-management`, `spacy-noun-chunks-lemmas`, `text-sectioning`, `sentiment-evaluation`, `review-datasets`, `python-packaging`, `browser-portable-python`, `pytest-testing`, `git-pr-workflow` |
| `spacy-expert` | 8 | `spacy-pipeline-models`, `spacy-ner`, `spacy-noun-chunks-lemmas`, `spacy-dependency-parsing`, `text-sectioning`, `python-packaging`, `pytest-testing`, `git-pr-workflow` |
| `dataset-curator` | 5 | `text-sectioning`, `review-datasets`, `licensing-attribution`, `technical-writing`, `git-pr-workflow` |
| `build-pipeline-engineer` | 10 | `nltk-data-management`, `spacy-pipeline-models`, `json-data-contract`, `data-size-budgeting`, `python-packaging`, `deterministic-builds`, `pytest-testing`, `netlify-build-config`, `cross-agent-handoffs`, `git-pr-workflow` |
| `pyodide-engineer` | 12 | `nltk-tokenizing`, `vader-sentiment`, `nltk-data-management`, `data-size-budgeting`, `browser-portable-python`, `pyodide-wasm`, `web-workers`, `browser-performance`, `netlify-platform-limits`, `netlify-static-hosting-headers`, `cross-agent-handoffs`, `git-pr-workflow` |
| `frontend-engineer` | 10 | `json-data-contract`, `web-workers`, `static-frontend`, `data-visualization`, `accessibility`, `browser-performance`, `playwright-e2e`, `netlify-static-hosting-headers`, `cross-agent-handoffs`, `git-pr-workflow` |
| `ux-dataviz-designer` | 5 | `vocabulary-richness`, `json-data-contract`, `static-frontend`, `data-visualization`, `accessibility` |
| `netlify-deploy-engineer` | 9 | `nltk-data-management`, `spacy-pipeline-models`, `data-size-budgeting`, `python-packaging`, `browser-performance`, `netlify-build-config`, `netlify-platform-limits`, `netlify-static-hosting-headers`, `git-pr-workflow` |
| `qa-test-engineer` | 12 | `nltk-tokenizing`, `vader-sentiment`, `sentiment-evaluation`, `json-data-contract`, `deterministic-builds`, `pytest-testing`, `pyodide-wasm`, `accessibility`, `browser-performance`, `playwright-e2e`, `git-pr-workflow`, `code-review` |
| `evaluation-docs-analyst` | 8 | `nltk-frequency-collocations`, `vocabulary-richness`, `vader-sentiment`, `spacy-ner`, `sentiment-evaluation`, `review-datasets`, `licensing-attribution`, `technical-writing` |

## Most-shared skills
`git-pr-workflow` (9), `cross-agent-handoffs` (5), `browser-performance` (4), `json-data-contract` (4), `netlify-platform-limits` (4), `nltk-data-management` (4), `pytest-testing` (4), `python-packaging` (4), `vader-sentiment` (4)

These shared skills are where a misunderstanding would spread. Their rules live in one `SKILL.md` each, so every agent that preloads one gets identical text.

## How to use the team
```bash
claude --agent orchestrator          # run a session as Olive, who delegates to the others
```
Or, in any session: "Use the nltk-expert subagent to ...", or `@"spacy-expert (agent)" ...`. See `knowledge/orchestrator/claude-code-delegation.md`.

## Team audit after the first build (meta-agent, 2026-12-01)

Sources: [`plan.md`](plan.md), [`reviews/`](reviews/), `.claude/agent-memory/`, the code under `pipeline/`, `schema/`, `site/`. Lessons: [`knowledge/meta-agent/lessons-first-build.md`](../knowledge/meta-agent/lessons-first-build.md).

**What changed in the team files**
- All 12 agent prompts: app name, job and deliverables now name the real files from `docs/plan.md` §2 (e.g. `site/data/texts/<id>.json`, `pipeline/entity_patterns.jsonl`, `docs/design/ui-spec.md`, `site/content/*.json`). Names, models, tools and skills lists are unchanged.
- Ownership fixes in prompts: `pipeline/sections.py` moved from dataset-curator to **nltk-expert** (curator reviews it); `tests/pyodide/parity.mjs` belongs to QA, not pyodide-engineer; `eval.json` belongs to evaluation-docs-analyst via `pipeline.evaluate`, not the build.
- Two lines added to every prompt: "`docs/plan.md` wins over a stale note; name it in your handoff", and the **Memory to save** fallback for read-only tasks.
- Skills: contract, budgets, build command, Python 3.13, collocations per sentence, `warmUp()` on the Analyze view, Node `packageCacheDir`, e2e on the Playwright library with `node --test`, new library/eval facts. Skill names are unchanged (`review-datasets` now covers the whole library and the evaluation data).
- Knowledge: all folders except `knowledge/netlify-deploy-engineer/` (its owner updates it). New notes: `knowledge/dataset-curator/library.md`, `knowledge/meta-agent/lessons-first-build.md`.

**Handoffs and role checks**
| Interface | Producer → consumers | Status |
|---|---|---|
| `sections.split(text, kind)` | nltk-expert → spacy-expert, build, pyodide | Owner fixed in prompts and skills |
| `nltk_features.analyze(text, kind, max_chars=None)` | nltk-expert → build, evaluation (`sentiment_only`), pyodide | Matches code |
| `spacy_features.extract(doc, sections)` | spacy-expert → build | Matches code; review B1 (bare `Union` pattern) open with the owner |
| `site/data` JSON + schema | build → frontend, QA, pyodide (live shape) | Matches code |
| Worker protocol + client | pyodide → frontend, QA | Matches code |
| `data-testid` contract | frontend → QA | In plan §6; referenced from frontend and QA notes |

**Open gaps for the lead**
- `docs/expert-roster.md` still describes a review-only app (`reviews/<id>.json`, Python 3.12, IMDB). Outside this task's file list; regenerate or edit it next.
- CLAUDE.md is being updated by the lead; skills and notes now assume Python 3.13, `analyze(text, kind)` and `split(text, kind)`.
- `.claude/skills/netlify-static-hosting-headers` does not mention the deliberate "no custom cache on `/py/*`" decision; netlify-deploy-engineer should confirm it alongside their knowledge update.
