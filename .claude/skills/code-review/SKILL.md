---
name: code-review
description: "Reviewing other agents' work against the docs, the JSON contract and the project rules. Use when reviewing a PR or a handoff."
user-invocable: false
---

# Code review

- Check against: the JSON schema, `docs/`, CLAUDE.md rules (Netlify-only, NLTK 3.9.4 pin, no spaCy in browser code, `textContent` for user text).
- Run the PR's "How to verify" commands yourself; don't trust claims.
- Classify findings: blocking (wrong output, broken contract, license problem), should-fix, nit.
- Approve only when tests pass and the deploy preview works.

## Deeper reference
- [`knowledge/orchestrator/git-pr.md`](../../../knowledge/orchestrator/git-pr.md)
- [`knowledge/meta-agent/agent-design-checklist.md`](../../../knowledge/meta-agent/agent-design-checklist.md)

## Sources
- https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews
