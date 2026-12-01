---
name: agent-design
description: "Designing Claude Code subagents and skills for this team: frontmatter fields, model choice, preloaded skills, knowledge folders, prompts. Use when creating or changing anything in .claude/agents, .claude/skills or knowledge/."
user-invocable: false
---

# Agent design

- Subagent file: `.claude/agents/<name>.md`, YAML frontmatter (`name` and `description` required; `tools`, `model`, `skills`, `color`, `memory` optional), Markdown body = system prompt.
- `skills:` preloads the FULL skill content at startup (max 32 names). Skills with `disable-model-invocation: true` can't be preloaded.
- Skill file: `.claude/skills/<name>/SKILL.md`; `description` decides when it loads; keep under 500 lines; put detail in supporting files.
- Background-knowledge skills use `user-invocable: false`.
- Every agent prompt: persona, job, "read knowledge/<agent>/INDEX.md first", deliverables, must-nots, handoff format.
- Model choice: opus for open-ended planning and hard unknowns, sonnet for most coding, haiku for narrow, checklist-driven work.
- Project agents load only in a session started after `.claude/agents/` exists; restart the session after creating them.
- Agent-team teammates get `tools`, `model` and the body but not `skills`: keep the "read your knowledge folder" step in every body.

## Deeper reference
- [`knowledge/meta-agent/subagent-reference.md`](../../../knowledge/meta-agent/subagent-reference.md)
- [`knowledge/meta-agent/skills-reference.md`](../../../knowledge/meta-agent/skills-reference.md)
- [`knowledge/meta-agent/agent-design-checklist.md`](../../../knowledge/meta-agent/agent-design-checklist.md)

## Sources
- https://code.claude.com/docs/en/sub-agents
- https://code.claude.com/docs/en/skills
