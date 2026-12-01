# Subagent file reference (code.claude.com/docs/en/sub-agents)

## File
`.claude/agents/<name>.md` (project scope). YAML frontmatter between `---` lines, then the Markdown body, which "becomes the system prompt that guides the subagent's behavior". Subagents get this prompt plus environment details, **not** the Claude Code system prompt. Claude Code watches `.claude/agents/` and picks up edits within seconds. **Observed here:** if `.claude/agents/` didn't exist when the session started, the project agents don't load until a new session is started.

## Frontmatter fields we use
| Field | Notes from the docs |
|---|---|
| `name` (required) | Unique id ≤ 256 chars; can't contain `:` or start with `-` |
| `description` (required) | "When Claude should delegate to this subagent." Add "use proactively" to encourage delegation. Combined descriptions over 15,000 tokens trigger a startup warning |
| `tools` | Comma-separated or YAML list; omit to inherit all. If nothing resolves, the agent fails to launch. "To preload Skills into context, use the `skills` field rather than listing `Skill` here" |
| `model` | `sonnet`, `opus`, `haiku`, `fable`, a full model id, or `inherit`. Default: same model as the conversation that starts it |
| `skills` | "Skills to preload into the subagent's context at startup. The full skill content is injected." Max 32 distinct names. Can't preload skills with `disable-model-invocation: true` |
| `memory` | `user`, `project` or `local`. `project` = `.claude/agent-memory/<name>/`, shareable via git (the docs' recommended default) |
| `color` | `red`, `blue`, `green`, `yellow`, `purple`, `orange`, `pink`, `cyan` |
| Others available | `disallowedTools`, `permissionMode`, `maxTurns`, `mcpServers`, `hooks`, `background`, `effort`, `isolation: worktree`, `omitClaudeMd`, `initialPrompt` |

Unknown fields are ignored silently; multi-word names are camelCase (`maxTurns`, `disallowedTools`).

## Files Claude Code skips
No `name`; `---` not on the first line; `name` invalid; `name` without `description`; **YAML that doesn't parse**. (We quote every description with JSON-style double quotes because descriptions contain `: `, which breaks plain YAML.) Check with `claude plugin validate .claude/agents`.

## Model resolution order
1. per-invocation `model` parameter → 2. frontmatter `model` → 3. `CLAUDE_CODE_SUBAGENT_MODEL` → 4. parent's model.

## Tools in background subagents
Subagents start in the background by default and keep `Read`, `Grep`, `Glob`, `Bash`, `Edit`, `Write`, `WebFetch`, `WebSearch`, `TodoWrite`, `Skill`, ... Most other built-ins are removed. `AskUserQuestion` is never available to subagents.

## Spawning other agents
`Agent` in `tools` lets an agent delegate (nesting up to 3 layers by default). `Agent(a, b)` allowlists only apply when the agent is the main thread (`claude --agent`).

## Sources
- https://code.claude.com/docs/en/sub-agents (Write subagent files; Frontmatter reference; Choose a model; Control subagent capabilities; Preload skills; Enable persistent memory)
