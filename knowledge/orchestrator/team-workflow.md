# Team workflow

## Milestones
| Milestone | Done when | Main owners |
|---|---|---|
| M0 Contract | JSON Schema + fixture JSON + function signatures agreed | build-pipeline-engineer, nltk-expert, spacy-expert, frontend-engineer, pyodide-engineer |
| M1 Data + pipeline | `python -m pipeline.build` writes valid `site/data/` locally; tests pass | dataset-curator, nltk-expert, spacy-expert, build-pipeline-engineer |
| M2 Static UI | Library, Review and About views render fixture and real JSON | ux-dataviz-designer, frontend-engineer |
| M3 Live mode | Analyze view runs `nltk_features.analyze` in Pyodide; parity test passes | pyodide-engineer, frontend-engineer |
| M4 Ship | Netlify production deploy; e2e, axe and performance checks green | netlify-deploy-engineer, qa-test-engineer |
| M5 Report | `docs/report.md`, README, About copy; numbers reproduced | evaluation-docs-analyst |

## Ordering rule: contract first
Agree the JSON shape and function signatures (M0) before anyone builds. Then producers (NLTK, spaCy, pipeline) and consumers (frontend, Pyodide) work **in parallel** against fixture JSON. That's the main way to keep 12 agents from blocking each other.

## Delegation message template
Subagents start with a fresh context: they don't see this conversation (Claude Code docs › subagents › "What loads at startup"). Every delegation must include:
```
Goal: <one sentence>
Files you own for this task: <paths>
Inputs: <paths/specs to read>
Acceptance check: <exact command(s) and expected result>
Constraints: CLAUDE.md rules + <task-specific>
Hand back: the handoff note (Done / Contract changes / How to verify / Open questions / Next owner)
```

## Avoiding conflicts
- One owner per file per task. Two agents never edit the same file at once.
- Interface owners: schema (build-pipeline-engineer), `nltk_features.py` API (nltk-expert), `spacy_features.py` (spacy-expert), `sections.py` (dataset-curator), worker protocol (pyodide-engineer).
- Parallel work in separate git branches (or `isolation: worktree` subagents).

## Re-planning
If a task bounces twice between agents, stop and re-plan: usually a contract is unclear. Ask the meta-agent if the cause is an agent's prompt or knowledge.

## Sources
- https://code.claude.com/docs/en/sub-agents#manage-subagent-context
- https://code.claude.com/docs/en/sub-agents#common-patterns (chain subagents, parallel research)
- https://code.claude.com/docs/en/best-practices
