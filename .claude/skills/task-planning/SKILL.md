---
name: task-planning
description: "Planning the project: milestones M1-M5, task breakdown, dependency order and definition of done. Use when planning, re-planning or checking progress."
user-invocable: false
---

# Task planning

- Milestones: M1 data + NLTK/spaCy modules + build JSON; M2 static UI over the JSON; M3 Pyodide live mode; M4 tests, accessibility, performance, deploy; M5 evaluation report and final docs.
- Order: contract first (JSON schema), then producers (NLTK, spaCy, pipeline) and consumers (frontend, Pyodide) in parallel against fixture JSON.
- Each task: owner agent, inputs, output files, acceptance check, reviewer.
- Definition of done: code + tests + docs updated + deploy preview green + reviewer approval.
- Re-plan when a task is blocked for more than one handoff cycle.

## Deeper reference
- [`knowledge/orchestrator/team-workflow.md`](../../../knowledge/orchestrator/team-workflow.md)
- [`knowledge/orchestrator/project-decisions.md`](../../../knowledge/orchestrator/project-decisions.md)

## Sources
- docs/expert-roster.md
- https://code.claude.com/docs/en/sub-agents
