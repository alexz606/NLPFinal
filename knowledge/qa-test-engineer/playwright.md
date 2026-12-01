# Playwright end-to-end tests (playwright.dev)

## Setup (Installation)
```bash
npm init playwright@latest
npx playwright test
npx playwright test tests/example.spec.ts     # one file
```
`playwright.config` "centralizes configuration: target browsers, timeouts, retries, projects, reporters and more."
In this repo's cloud sandbox, Chromium and Playwright are preinstalled: don't run `playwright install`, and pass `--trace off` unless debugging.

## Serving the static site (Web server)
```ts
// playwright.config.ts
export default defineConfig({
  webServer: {
    command: "python -m http.server 8080 -d site",
    url: "http://localhost:8080",
    reuseExistingServer: !process.env.CI,
  },
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:8080" },
});
```
Set `BASE_URL` to the Netlify Deploy Preview URL to test the real deploy.

## Best practices (Best Practices)
- Test user-visible behavior; use locators like `page.getByRole("button", { name: "Analyze" })`.
- "Locators come with auto waiting and retry-ability."
- Web-first assertions: `await expect(page.getByRole("heading", { name: /tone/i })).toBeVisible()`.
- Avoid fixed sleeps.

## Our core specs
1. Library loads, lists ≥ 1 review, filter by positive/negative works.
2. Review page: tone chart canvas has an `aria-label`; the data table has as many rows as sections; the entities panel shows a list or the empty message.
3. Analyze: type "Great cast. Terrible plot!", click Analyze, wait (timeout 60 s) for results. Expect two sentences with tones `+0.62` and `−0.53` (from the verified Pyodide run: 0.6249, −0.5255).
4. About: accuracy numbers match `eval.json`.
5. Keyboard: Tab through the Analyze form and submit with Enter.

## Sources
- https://playwright.dev/docs/intro
- https://playwright.dev/docs/test-webserver
- https://playwright.dev/docs/best-practices
- https://playwright.dev/docs/writing-tests
