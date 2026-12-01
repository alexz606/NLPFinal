---
name: git-pr-workflow
description: "Branches, commits and pull requests for this repo: one task per branch, small PRs, review and green checks before merge to main. Use when committing, opening or reviewing a PR."
user-invocable: false
---

# Git pr workflow

- Branch per task: `<agent>/<short-task>` (e.g. `nltk/vader-sections`). Never commit straight to `main` except docs the project lead asks for.
- Small PRs (< 400 changed lines where possible) with a description: what, why, how tested, screenshots for UI.
- A PR merges only when: tests pass, the Netlify Deploy Preview builds, and the QA agent (or orchestrator for docs) approves.
- Don't commit generated files (`site/data/`, `site/py/`, `site/pyodide/nltk_data.zip`, `nltk_data/`, `node_modules/`) or secrets.
- Commit messages: imperative summary line, blank line, details.

## Deeper reference
- [`knowledge/orchestrator/git-pr.md`](../../../knowledge/orchestrator/git-pr.md)

## Sources
- https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests
