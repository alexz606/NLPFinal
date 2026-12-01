# Knowledge: meta-agent (Mira)

Read this index first. Notes are condensed from the official Claude Code docs (code.claude.com/docs/en/sub-agents, /skills, /memory, /agent-teams), fetched 2026-12-01.

| Note | Read when |
|---|---|
| [subagent-reference.md](subagent-reference.md) | **Always first** when editing `.claude/agents/*.md` |
| [skills-reference.md](skills-reference.md) | Editing `.claude/skills/*/SKILL.md` |
| [agent-design-checklist.md](agent-design-checklist.md) | Reviewing an agent, adding a role, fixing a failed handoff |
| [memory-and-context.md](memory-and-context.md) | What each agent sees at startup; memory and CLAUDE.md sizing |
| [lessons-first-build.md](lessons-first-build.md) | Before changing the team process; after any contract change (stale-note checklist) |

Where things live:
- Agents: `.claude/agents/<name>.md` (12)
- Skills: `.claude/skills/<skill>/SKILL.md` (35), mapped in `docs/expert-roster.md`
- Knowledge: `knowledge/<agent>/INDEX.md` + notes
- Team table (names, models, personalities): `docs/agent-brains.md`
- Regenerating: the agent and skill files were generated from one table; if you edit by hand, keep `docs/expert-roster.md` and `docs/agent-brains.md` in sync.
- The project contract is `docs/plan.md`; knowledge notes and skills must match it. Peer reviews: `docs/reviews/`.
- Validate after every edit: `claude plugin validate .claude/agents`, `claude plugin validate .claude/skills`, and check that relative links in `knowledge/` resolve.
