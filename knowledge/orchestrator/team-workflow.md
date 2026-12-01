# Team workflow

## Milestones
| Milestone | Done when | Main owners |
|---|---|---|
| M0 Contract | `docs/plan.md`: file ownership, function signatures, JSON shape, worker protocol, `data-testid` list, acceptance checks | orchestrator (with every interface owner) |
| M1 Data + pipeline | `python -m pipeline.build` writes valid `site/data/` locally; tests pass | dataset-curator, nltk-expert, spacy-expert, build-pipeline-engineer |
| M2 Static UI | Library, Text detail, About and Resources views render fixture and real JSON | ux-dataviz-designer, frontend-engineer |
| M3 Live mode | Analyze view runs `nltk_features.analyze(text, kind)` in Pyodide; parity test passes | pyodide-engineer, frontend-engineer |
| M4 Ship | Netlify production deploy; e2e, axe and performance checks green | netlify-deploy-engineer, qa-test-engineer |
| M5 Report | `docs/report.md`, README, `docs/GUIDE.md`, About copy; numbers from the real `eval.json` | evaluation-docs-analyst |

## Ordering rule: contract first
Agree the JSON shape and function signatures (M0) before anyone builds. Then producers (NLTK, spaCy, pipeline) and consumers (frontend, Pyodide) work **in parallel** against fixture JSON. That's the main way to keep 12 agents from blocking each other.

## Launch waves (what worked in the first build)
1. **Wave 1, 8 in parallel, no dependencies:** curator, nltk, spacy, schema + fixtures (fixtures first), UX spec, Netlify config, Pyodide bundler/worker, content + guide draft.
2. **Wave 2, each starts when its input files exist:** frontend, `build.py`, `evaluate.py`, live analyze, QA tests.
3. **Wave 3:** QA full local run (`docs/plan.md` §8), then final docs with real numbers.
4. **Wave 4, peer review in pairs, read-only:** nltk ↔ pyodide, spacy ↔ build, frontend ↔ ux, netlify ↔ qa, curator ↔ evaluation. Findings go to `docs/reviews/<reviewer>-on-<owner>.md`; owners fix in a later round.

Shared checkout rules: only the build owner and QA write `site/data/`; everyone else writes to their scratchpad or `tmp_path`. Nobody but the lead commits. Check `git diff` before assuming the tree equals a commit (WIP checkpoints can sweep in half-done files).

## Delegation message template
Subagents start with a fresh context: they don't see this conversation (Claude Code docs › subagents › "What loads at startup"). Every delegation must include:
```
Goal: <one sentence>
Files you own for this task: <paths>
Inputs: <paths/specs to read>
Acceptance check: <exact command(s) and expected result>
Constraints: CLAUDE.md rules + <task-specific>
Hand back: the handoff note (Done / Contract changes / How to verify / Open questions / Next owner; plus Memory to save for read-only tasks)
```

## Avoiding conflicts
- One owner per file per task. Two agents never edit the same file at once.
- Interface owners: schema + fixtures (build-pipeline-engineer), `sections.py` and `nltk_features.py` (nltk-expert; dataset-curator reviews sections), `spacy_features.py` (spacy-expert), `dataset.py` (dataset-curator), `eval.json` (evaluation-docs-analyst), worker protocol (pyodide-engineer). Full table: `docs/plan.md` §2.
- Parallel work in separate git branches (or `isolation: worktree` subagents).

## Re-planning
If a task bounces twice between agents, stop and re-plan: usually a contract is unclear. Ask the meta-agent if the cause is an agent's prompt or knowledge.

After any contract change, ask the meta-agent to update knowledge notes and skills in the same round. In the first build, agents kept finding stale notes (3.12, `reviews/<id>.json`, a 4.5 MB zip) and had to work around them. See `../meta-agent/lessons-first-build.md`.

## Sources
- https://code.claude.com/docs/en/sub-agents#manage-subagent-context
- https://code.claude.com/docs/en/sub-agents#common-patterns (chain subagents, parallel research)
- https://code.claude.com/docs/en/best-practices
