# What agents see, and memory (code.claude.com docs)

## A subagent's starting context (sub-agents › "What loads at startup")
- **System prompt**: its own body + environment details.
- **Task message**: the delegation prompt.
- **CLAUDE.md files**: every level the main conversation loads (unless `omitClaudeMd: true`).
- **Git status** snapshot.
- **Preloaded skills**: full content of every skill in `skills:`.
- Not included: the parent conversation, skills the parent already invoked, files the parent read, the parent's auto memory.
- Its context window is sized by **its own model**.

## Persistent memory (sub-agents › "Enable persistent memory")
- `memory: project` → `.claude/agent-memory/<name>/`, shareable via version control (recommended default).
- When enabled, the prompt includes instructions for the memory directory plus "the first 200 lines or 25KB of `MEMORY.md`", and Read/Write/Edit are enabled.
- Tips from the docs: ask the agent to consult memory before work and to save what it learned after.
- Memory is part of auto memory: if auto memory is off, the `memory` field has no effect.
- **Observed in the first build:** agents in read-only tasks (peer reviews) could not write their memory. Our prompts ask them to put a **Memory to save** list in the handoff instead; the lead or meta-agent copies it into `.claude/agent-memory/<name>/MEMORY.md`.

## CLAUDE.md sizing (memory docs)
- "Target under 200 lines per CLAUDE.md file. Longer files consume more context and reduce adherence."
- CLAUDE.md can import files with `@path/to/file`. Imports load into context too, so don't import the whole knowledge base.
- Our design: CLAUDE.md = team overview + hard rules (short); details in `knowledge/` read on demand; standing rules in preloaded skills.

## Agent teams difference
Teammates spawned from our definitions get `tools`, `model` and the body, but **not `skills`** ("Claude Code doesn't apply the definition's `skills` to a teammate"). The knowledge-folder instruction in each body is what keeps teammates informed, so standing rules a teammate must follow belong in the body or the knowledge notes, not only in a skill.

## Sources
- https://code.claude.com/docs/en/sub-agents#manage-subagent-context
- https://code.claude.com/docs/en/sub-agents#enable-persistent-memory
- https://code.claude.com/docs/en/memory
- https://code.claude.com/docs/en/agent-teams#use-subagent-definitions-for-teammates
