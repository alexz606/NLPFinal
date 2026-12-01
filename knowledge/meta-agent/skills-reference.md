# Skills reference (code.claude.com/docs/en/skills)

## Location and structure
- Project skill: `.claude/skills/<skill-name>/SKILL.md`, committed so the team gets it.
- "Every skill needs a `SKILL.md` file with two parts: YAML frontmatter between `---` markers that tells Claude when to use the skill, and markdown content with the instructions Claude follows when the skill runs."
- Supporting files may sit next to `SKILL.md`; reference them from it. "Keep `SKILL.md` under 500 lines."
- Don't name a folder `synced` or `anthropic-skills`.

## Frontmatter
| Field | Use |
|---|---|
| `name` | Command name; defaults to the folder name |
| `description` (recommended) | What it does and when to use it; key use case first. `description` + `when_to_use` are truncated at 1,536 characters in the listing |
| `user-invocable: false` | "Only Claude can invoke the skill." For background knowledge (all our skills) |
| `disable-model-invocation: true` | Only the user can invoke it. Also **prevents preloading into subagents**, so never set it on our skills |
| `allowed-tools`, `disallowed-tools`, `model`, `effort`, `context: fork`, `agent`, `paths`, `hooks` | Available; not used by our knowledge skills |

## Content guidance from the docs
- Reference content (conventions, domain knowledge) runs inline.
- "Keep the body itself concise. Once a skill loads, its content stays in context across turns, so every line is a recurring token cost. State what to do rather than narrating how or why."
- Loading: in a normal session only descriptions are in context until a skill is invoked. **Preloaded skills in subagents inject the full content at startup.**

## Our convention
- 35 skills, one per skill in `docs/expert-roster.md`.
- Body = 5–8 standing rules + "Deeper reference" links into `knowledge/` + sources.
- Detail lives in `knowledge/`, not in the skill (keeps preloaded context small).

## Sources
- https://code.claude.com/docs/en/skills (Choose where skills load; Types of skill content; Frontmatter reference; Add supporting files; Control who invokes a skill; Skill content lifecycle)
