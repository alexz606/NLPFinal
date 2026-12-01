---
name: task-planning
description: "Planning the project: milestones M1-M5, task breakdown, dependency order and definition of done. Use when planning, re-planning or checking progress."
user-invocable: false
---

# Task planning

- Milestones: M1 data + NLTK/spaCy modules + build JSON; M2 static UI over the JSON; M3 Pyodide live mode; M4 tests, accessibility, performance, deploy; M5 evaluation report and final docs.
- Order: M0 contract first (`docs/plan.md`: file ownership, Python signatures, JSON shape, fixtures, acceptance checks), then producers (NLTK, spaCy, pipeline) and consumers (frontend, Pyodide) in parallel waves against fixture JSON, then QA's full run, docs, and peer-review pairs.
- Each task: owner agent, inputs, output files, acceptance check, reviewer.
- Definition of done: code + tests + docs updated + deploy preview green + reviewer approval.
- Re-plan when a task is blocked for more than one handoff cycle.
- After a contract change, ask the meta-agent to update knowledge notes and skills in the same round; stale notes were the main friction in the first build.

## Deeper reference
- [`knowledge/orchestrator/team-workflow.md`](../../../knowledge/orchestrator/team-workflow.md)
- [`knowledge/orchestrator/project-decisions.md`](../../../knowledge/orchestrator/project-decisions.md)

## Sources
- docs/expert-roster.md
- https://code.claude.com/docs/en/sub-agents
