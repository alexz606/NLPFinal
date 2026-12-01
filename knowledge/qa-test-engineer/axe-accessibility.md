# Automated accessibility tests (playwright.dev › Accessibility testing)

Playwright's guide uses the `@axe-core/playwright` package, "which adds support for running the axe accessibility testing engine as part of your Playwright tests."

```ts
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const path of ["/#/", "/#/review/pos__cv000_29590", "/#/analyze", "/#/about"]) {
  test(`no a11y violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole("main").waitFor();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
```
- The guide's steps: import the package, navigate, await `AxeBuilder.analyze()`, assert there are no violations.
- Scan in both light and dark mode (`page.emulateMedia({ colorScheme: "dark" })`).
- axe catches only automatically detectable issues; also do a manual keyboard pass and check chart text alternatives (see `../ux-dataviz-designer/complex-images.md`).

## Sources
- https://playwright.dev/docs/accessibility-testing
- https://www.w3.org/WAI/WCAG22/quickref/
