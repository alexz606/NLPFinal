---
name: playwright-e2e
description: "End-to-end browser tests with the Playwright library and node --test against a local static server or a Netlify deploy preview. Use when writing or running UI tests."
user-invocable: false
---

# Playwright e2e

- `e2e/` uses the `playwright` **library** + `@axe-core/playwright` under Node's test runner (not `@playwright/test`). Run: `cd e2e && npm ci` once, then `node --test e2e/` from the repo root.
- `e2e/helpers.mjs` starts a tiny static server of `site/` unless `BASE_URL` is set (`BASE_URL=http://localhost:8080/` or a deploy preview URL). `CHROMIUM_PATH` picks a preinstalled browser (e.g. `/usr/bin/google-chrome`). Don't run `playwright install`.
- `OFFLINE=1` skips CDN-dependent tests (Pyodide, Chart.js) with a reason; nothing else may be skipped.
- Locate by the `data-testid` contract in `docs/plan.md` §6 (`text-card-<id>`, `section-sentiment-chart`, `analyze-submit`, ...) or by role; prefer web-first waits over sleeps.
- Core flows: Library groups and cards; Text detail panels + data tables; Pyodide requested only on Analyze; Analyze warms up on open, rejects > 20,000 chars, live result equals CPython, user text never parsed as HTML; About tables match `eval.json`; Resources links are https; axe in light and dark mode.
- Pyodide test timeout: 120 s for the first analyze (cold load measured 4.7 s in headless Chrome, plus download).

## Deeper reference
- [`knowledge/qa-test-engineer/playwright.md`](../../../knowledge/qa-test-engineer/playwright.md)

## Sources
- https://playwright.dev/docs/library
- https://nodejs.org/api/test.html
- https://playwright.dev/docs/best-practices
