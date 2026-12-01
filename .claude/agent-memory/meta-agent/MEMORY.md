# Mira (meta-agent) memory

## 2026-12-01: knowledge/skills refresh after the first build
- Source of truth order: `docs/plan.md` > code under pipeline/schema/site > knowledge notes. The plan file is not valid UTF-8 for the Read/Edit tools (a stray byte); read it with `sed`/`cut` in Bash.
- Code differs slightly from the plan: `sentiment_only(text, kind, max_chars=None)` also takes max_chars; `evaluate.py` document method scores the detokenized `text`, not `raw`; manifest `datasets[]` has extra keys (license_source, license_caveats, version, used_for).
- Edit method that worked: Python scripts with `assert s.count(old) == 1` per replacement (fails loudly on drift), one script per folder.
- Validate: `claude plugin validate .claude/agents` and `.claude/skills`; link check script = regex `](path)` outside code fences, resolve relative to the file; also check backtick `../x.md` pointers.
- The lead makes WIP checkpoint commits during my task, so `git status` can look clean even though my edits exist. Check `git log -3` and file contents before thinking edits were lost.
- Agents now say: plan wins over stale notes; read-only tasks list **Memory to save** in the handoff. Record those lists into other agents' MEMORY.md when asked.
- Still stale (outside my last task's file list): `docs/expert-roster.md`; `knowledge/netlify-deploy-engineer/` (owner was updating it); netlify-static-hosting-headers skill lacks the `/py/*` no-cache decision.
- Only URLs I could verify go in notes (removed an unverified law.cornell.edu link).
