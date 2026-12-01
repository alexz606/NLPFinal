---
name: playwright-e2e
description: "End-to-end browser tests with Playwright against a local static server or a Netlify deploy preview. Use when writing or running UI tests."
user-invocable: false
---

# Playwright e2e

- Set up with `npm init playwright@latest`; run with `npx playwright test --trace off`.
- `webServer: { command: "python -m http.server 8080 -d site", url: "http://localhost:8080", reuseExistingServer: !process.env.CI }`.
- Use user-facing locators: `page.getByRole("button", { name: "Analyze" })`; web-first assertions (`await expect(locator).toBeVisible()`).
- Core flows: open library, open a review, check charts and entity lists render, run Analyze on a known review and compare the compound score to the CPython value.
- Pyodide test timeout: allow 60 s for the first analyze.
- In this repo's cloud sandbox, Chromium is preinstalled; don't run `playwright install`.

## Deeper reference
- [`knowledge/qa-test-engineer/playwright.md`](../../../knowledge/qa-test-engineer/playwright.md)

## Sources
- https://playwright.dev/docs/intro
- https://playwright.dev/docs/test-webserver
- https://playwright.dev/docs/best-practices
