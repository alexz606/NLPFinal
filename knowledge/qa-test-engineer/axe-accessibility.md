# Automated accessibility tests (playwright.dev › Accessibility testing)

Playwright's guide uses the `@axe-core/playwright` package, "which adds support for running the axe accessibility testing engine as part of your Playwright tests."

```js
// e2e/a11y.test.mjs (as built: Playwright library + node:test)
import { test } from "node:test";
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
// views: #/, #/text/speech-1961-kennedy, #/text/song-amazing-grace, #/text/review-pos-cv000-29590,
//        #/analyze, #/about, #/resources, #/nope; each waits for a data-testid, light and dark
const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
assert.equal(violations.length, 0);
```
Plus: every library text detail page, and the Analyze view with a live result (CDN-dependent, skipped only with `OFFLINE=1`).
- The guide's steps: import the package, navigate, await `AxeBuilder.analyze()`, assert there are no violations.
- Scan in both light and dark mode (`page.emulateMedia({ colorScheme: "dark" })`).
- axe catches only automatically detectable issues; also do a manual keyboard pass and check chart text alternatives (see `../ux-dataviz-designer/complex-images.md`).

## Sources
- https://playwright.dev/docs/accessibility-testing
- https://www.w3.org/WAI/WCAG22/quickref/
