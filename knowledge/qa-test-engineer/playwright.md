# Playwright end-to-end tests (playwright.dev)

## Our setup (as built)
- `e2e/` is a small Node package: `playwright` (the **library**, 1.63.0) + `@axe-core/playwright`, run by Node's built-in test runner, not `@playwright/test`.
```bash
(cd e2e && npm ci)                                   # once; never `playwright install` in the sandbox
node --test e2e/                                     # starts its own static server of site/
BASE_URL=http://localhost:8080/ node --test e2e/     # use an existing server or a deploy preview URL
OFFLINE=1 node --test e2e/                           # skip CDN-dependent tests (Pyodide, Chart.js) with a reason
CHROMIUM_PATH=/usr/bin/google-chrome node --test e2e/   # use a preinstalled browser
```
- `e2e/helpers.mjs`: `startServer()` (serves `site/`, or returns `BASE_URL`), `launch()` (headless Chromium, `--no-sandbox`), `CDN_SKIP`.
- Files: `app.test.mjs` (flows), `a11y.test.mjs` (axe), `headers.test.mjs` (Netlify headers; needs a deploy preview `BASE_URL`).
- Known gap (review B1 in `docs/reviews/netlify-deploy-engineer-on-qa-test-engineer.md`): data-dependent specs read the local `site/data`, so a run against a preview must not depend on a local build.

## Library API essentials (playwright.dev › Library)
- `const browser = await chromium.launch(); const page = await browser.newPage(); await page.goto(url);`
- Locators auto-wait: `page.getByTestId("analyze-submit")`, `page.getByRole("button", { name: "Analyze" })`. The library has no `expect`; assert with `node:assert` after `await locator.waitFor()` or `page.waitForFunction(...)`.
- Avoid fixed sleeps; wait for a test id, a role or a network response.

## Our core specs (as built)
1. Library `#/`: a card per text in its group (`library-group-<groupId>`, `text-card-<id>`), nav and footer links; **no** request to the Pyodide CDN.
2. Text detail `#/text/<id>`: panels and data tables; sentence list via `textContent`; charts render when Chart.js loads; unknown id → `not-found`.
3. About and Resources: `eval-table`, `confusion-matrix` match `eval.json`; Resources links are https and open safely.
4. Analyze `#/analyze`: form, `spacy-unavailable`, empty submit error, Pyodide warms up on open; polite `analyze-status`; > 20,000 chars rejected; live result equals CPython (`tests/fixtures/live_expected.json`); user text never parsed as HTML. Timeout 120 s for the first run.
5. Keyboard: Tab reaches the nav links with a visible focus ring.

## Sources
- https://playwright.dev/docs/library
- https://playwright.dev/docs/locators
- https://playwright.dev/docs/best-practices
- https://nodejs.org/api/test.html
- `e2e/`, `docs/plan.md` §6, §8
