---
name: cross-agent-handoffs
description: "Handoff format and interface specs between agents: JSON contract, worker message protocol, shared NLTK module, section rules. Use whenever work passes from one agent to another."
user-invocable: false
---

# Cross agent handoffs

- Handoff note (in the PR description or reply): **Done** (files changed), **Contract changes** (schemas/functions touched), **How to verify** (exact commands), **Open questions**, **Next owner**. Add **Memory to save** when your task was read-only.
- Shared interfaces and their owners (`docs/plan.md` §2): JSON schema + fixtures (build-pipeline-engineer), `pipeline/sections.py` and `pipeline/nltk_features.py` (nltk-expert; dataset-curator reviews sections), `pipeline/spacy_features.py` + `entity_patterns.jsonl` (spacy-expert), `pipeline/dataset.py` + `data/corpus.json` (dataset-curator), `eval.json` via `pipeline/evaluate.py` (evaluation-docs-analyst), worker protocol + `pyodide-client.js` + bundler (pyodide-engineer), `data-testid` contract (frontend-engineer, consumed by QA).
- Change an interface only with a note to every consumer listed in CLAUDE.md and `docs/plan.md`; need a change in a file you don't own? Put it under Open questions.
- Subagents don't see the conversation: every delegation must include file paths, the goal and the acceptance check.

## Deeper reference
- [`knowledge/orchestrator/team-workflow.md`](../../../knowledge/orchestrator/team-workflow.md)

## Sources
- https://code.claude.com/docs/en/sub-agents#manage-subagent-context
