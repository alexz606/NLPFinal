# Git and pull requests

## Pull requests (GitHub Docs › About pull requests)
A pull request proposes merging changes from one branch into another; reviewers can comment, approve or request changes, and status checks (like the Netlify Deploy Preview) show on it.

## Reviews (GitHub Docs › About pull request reviews)
Reviewers can **Comment**, **Approve** or **Request changes**. Required reviews and required status checks can be enforced with branch protection on `main` (GitHub Docs › About protected branches).

## Project rules
- Branch per task: `<agent>/<task>` (e.g. `spacy/entity-grouping`).
- PR description = the handoff note: Done / Contract changes / How to verify / Open questions / Next owner. UI PRs include a screenshot.
- Merge to `main` only when: tests pass, the Deploy Preview builds and loads, and QA approves (orchestrator approves docs-only PRs).
- Small PRs; one concern each.
- Never commit generated output (`site/data/`, `site/py/`, `site/pyodide/nltk_data.zip`, `nltk_data/`, `node_modules/`) or secrets. They are in `.gitignore`.
- Squash-merge to keep `main` readable.

## Recommended protection for `main`
Require a pull request, at least one approval, the Netlify Deploy Preview check, and the test workflow.

## Sources
- https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests
- https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews
- https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches
