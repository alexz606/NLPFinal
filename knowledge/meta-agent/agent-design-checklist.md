# Agent design checklist

Use when creating, auditing or fixing an agent.

## Definition
- [ ] `name` matches the roster and its knowledge folder (`knowledge/<name>/`).
- [ ] `description` says **when** to use it and names its outputs; under ~400 characters.
- [ ] `model` fits the work (table below).
- [ ] `tools` is the minimum needed (designers don't need Bash; only the orchestrator needs `Agent`).
- [ ] `skills` matches the roster's skill table exactly; ≤ 32; no skill with `disable-model-invocation`.
- [ ] `memory: project`.
- [ ] Frontmatter parses as YAML (quote descriptions).

## Prompt body
- [ ] Persona name + one-line personality (they/them when referring to the agent).
- [ ] **"Read `knowledge/<name>/INDEX.md` first"** instruction.
- [ ] Job, deliverables (file paths), must-nots (including the Netlify-only rule).
- [ ] Handoff note format.
- [ ] Memory update instruction, with the **Memory to save** fallback for read-only tasks.
- [ ] "`docs/plan.md` wins over a stale note" rule.

## Knowledge folder
- [ ] `INDEX.md` lists every note with "read when".
- [ ] Every note cites official sources with links; verified facts say so with the date.
- [ ] No contradictions with `docs/plan.md`, `CLAUDE.md` or `knowledge/orchestrator/project-decisions.md` (grep for old file names, versions and sizes after every contract change).

## Model choice rules
| Model | Use for | Our agents |
|---|---|---|
| opus | Open-ended planning, cross-team judgment, hard unknowns with tricky constraints | orchestrator, meta-agent, pyodide-engineer |
| sonnet | Most coding, analysis and writing | nltk-expert, spacy-expert, build-pipeline-engineer, frontend-engineer, ux-dataviz-designer, qa-test-engineer, evaluation-docs-analyst |
| haiku | Narrow, checklist-driven work from exact docs; escalates anything unusual | dataset-curator, netlify-deploy-engineer |

## Diagnosing a failed handoff
1. Did the delegation message include paths, goal and acceptance check? If not → orchestrator template.
2. Did the agent lack a fact? → add it to its knowledge folder (with source).
3. Did the agent ignore a rule it had? → move the rule into its preloaded skill (always in context) or its prompt body.
4. Wrong model for the difficulty? → change `model` and note why in `docs/agent-brains.md`.

## Sources
- https://code.claude.com/docs/en/sub-agents
- https://code.claude.com/docs/en/skills
