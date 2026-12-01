# Lessons from the first build (2026-12-01)

What the team learned building the Speech & Lyrics Analyzer (M0-M4 plus the Wave 4 peer reviews). Evidence: `docs/plan.md`, `docs/reviews/*.md`, `.claude/agent-memory/*/MEMORY.md`, git history (`WIP checkpoint` commits).

## What worked
| Practice | Why it worked | Keep doing |
|---|---|---|
| **Contract-first plan** (`docs/plan.md`) | One file fixed ownership (one owner per file), Python signatures, the JSON shape, the worker protocol, the `data-testid` list and per-task acceptance commands. Producers and consumers built against the same fixtures without waiting on each other. | Write the plan before Wave 1; put every interface change in it first |
| **Parallel waves** | Wave 1 had 8 tasks with no dependencies; Wave 2 tasks started as soon as their input files existed. Fixtures (`tests/fixtures/site_data/`) let the frontend and QA start before the real build. | Ask "which file does this task wait for?" and launch the moment it exists |
| **Peer-review pairs** (Wave 4) | Neighbours on an interface caught real defects that each owner's own tests passed: the bare `Union` ruler pattern splitting "Soviet Union", the 60 KB vs 80 KB budget mismatch, the stale CLAUDE.md signatures, the unverified NLTK data URL. | Pair agents across an interface, read-only, findings to `docs/reviews/<reviewer>-on-<owner>.md` |
| Exact acceptance commands per task | Agents quoted real output (hashes, counts, accuracy) in handoffs | Every delegation names the command and expected result |

## What didn't work
| Problem | Effect | Fix applied |
|---|---|---|
| **Stale knowledge notes and skills.** Written for a review-only app before the plan: `reviews/<id>.json`, Python 3.12, `bundle_nltk_data`, a 4.5 MB zip, 60 KB / 15 MB budgets, `analyze(text)`, IMDB | Agents followed the plan but spent time reconciling; reviewers filed doc mismatches as findings; memory notes say "needs a Mira update" | This update; agent prompts now say "plan wins, name the stale note"; orchestrator asks the meta-agent to refresh notes in the same round as a contract change |
| **Agent memory writes blocked in read-only review tasks** | Lessons from 10 reviewers were lost unless they were in the review file; only 4 of 12 agents ended with a `MEMORY.md` | Prompts and the handoff skill now ask for a **Memory to save** list; the lead or meta-agent records it |
| Shared checkout + WIP checkpoint commits | A checkpoint swept in a half-finished `pipeline/dataset.py` (dataset-curator memory) | Check `git diff`, not the last commit; only owners write their files |
| CLAUDE.md lagged the plan (signatures, Python version) | Consumers that read CLAUDE.md first could call the API wrong (pyodide-engineer review S4) | Lead updates CLAUDE.md with every contract change |

## Platform facts learned (Claude Code)
- Project agents only load in a session started after `.claude/agents/` exists. Restart the session after creating the folder.
- Agent-team teammates don't get the definition's `skills`; the "read your knowledge folder" step in each body is what informs them.
- `claude plugin validate .claude/agents` and `claude plugin validate .claude/skills` catch YAML that would make Claude Code skip a file; keep descriptions double-quoted.

## Checklist for the next contract change
1. Orchestrator updates `docs/plan.md`; lead updates CLAUDE.md.
2. Meta-agent greps `knowledge/`, `.claude/skills/`, `.claude/agents/` for the old names and numbers, fixes them, validates, checks links.
3. Owners' memory notes that say "knowledge note is stale" are resolved or answered.

## Sources
- `docs/plan.md`, `docs/reviews/`, `.claude/agent-memory/`
- https://code.claude.com/docs/en/sub-agents
- https://code.claude.com/docs/en/agent-teams
