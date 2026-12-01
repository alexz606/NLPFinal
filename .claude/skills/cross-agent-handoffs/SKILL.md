---
name: cross-agent-handoffs
description: "Handoff format and interface specs between agents: JSON contract, worker message protocol, shared NLTK module, section rules. Use whenever work passes from one agent to another."
user-invocable: false
---

# Cross agent handoffs

- Handoff note (in the PR description or reply): **Done** (files changed), **Contract** (schemas/functions touched), **How to verify** (exact commands), **Open questions**, **Next owner**.
- Shared interfaces and their owners: JSON schema (build-pipeline-engineer), `pipeline/nltk_features.py` API (nltk-expert), `pipeline/spacy_features.py` API (spacy-expert), `pipeline/sections.py` (dataset-curator with nltk-expert), worker protocol (pyodide-engineer).
- Change an interface only with a note to every consumer listed in CLAUDE.md.
- Subagents don't see the conversation: every delegation must include file paths, the goal and the acceptance check.

## Deeper reference
- [`knowledge/orchestrator/team-workflow.md`](../../../knowledge/orchestrator/team-workflow.md)

## Sources
- https://code.claude.com/docs/en/sub-agents#manage-subagent-context
