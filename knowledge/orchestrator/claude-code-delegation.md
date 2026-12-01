# Running the team in Claude Code

## Three ways to use the agents (Claude Code docs › subagents › "Invoke subagents explicitly")
1. **Natural language**: "Use the nltk-expert subagent to implement MATTR." Claude decides whether to delegate.
2. **@-mention**: `@"nltk-expert (agent)" implement MATTR`. Runs that subagent for one task.
3. **Session-wide**: `claude --agent orchestrator` runs the whole session as the orchestrator.

Automatic delegation uses each agent's `description`; "use proactively" in a description encourages it.

**Gotcha (observed in this project):** project agents only load in a session started after `.claude/agents/` exists. If the folder was created mid-session, start a new session before delegating.

## The orchestrator as main thread
- "When an agent runs as the main thread with `claude --agent`, it can spawn subagents using the Agent tool."
- `tools: Agent(worker, researcher)` would restrict which types it can spawn. **This allowlist only applies to the main-thread agent.** Our orchestrator lists plain `Agent`, so it can spawn any project agent.
- By default subagents can nest up to three layers below the main conversation (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` changes it).

## What a subagent receives at startup
Its own system prompt (the agent file body), the delegation message, the CLAUDE.md files, a git status snapshot, and the **full content of skills listed in its `skills:` field**. Not the parent conversation.

## Background vs foreground
Custom subagents spawned from the main conversation start in the background by default; Claude is notified when they finish. Background subagents keep `Read`, `Grep`, `Glob`, `Bash`, `Edit`, `Write`, `WebFetch`, `Skill` and a few more; most other built-in tools are removed.

## Agent teams (experimental)
- Separate Claude Code sessions with a team lead, shared tasks and direct messaging. Enable with `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`.
- A teammate can use one of our subagent definitions ("Spawn a teammate using the nltk-expert agent type...").
- Applied from the definition: `tools`, `model`, body. **Not applied: `skills`** ("Claude Code doesn't apply the definition's `skills` to a teammate"). The agents' "read your knowledge folder first" instruction still works, so teammates still get their knowledge.
- The docs recommend checking whether subagents are enough before using teams. For this project, start with subagents.

## Persistent memory
Each agent has `memory: project` → `.claude/agent-memory/<agent>/MEMORY.md` (committed, shared). The first 200 lines / 25 KB load into the agent's prompt.
In the first build, agents on read-only tasks (the Wave 4 peer reviews) could not write memory, and only 4 of 12 agents ended with a `MEMORY.md`. Agent prompts now ask for a **Memory to save** list in the handoff; record it for them.

## Sources
- https://code.claude.com/docs/en/sub-agents
- https://code.claude.com/docs/en/agent-teams
- https://code.claude.com/docs/en/memory
