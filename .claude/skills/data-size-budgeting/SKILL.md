---
name: data-size-budgeting
description: "Keeping generated JSON and browser downloads small: per-file budgets, what ships to the browser, compression. Use when adding data to site/ or Pyodide assets."
user-invocable: false
---

# Data size budgeting

- Budgets: `index.json` <= 100 KB, each `reviews/<id>.json` <= 60 KB, total `site/data/` <= 15 MB, `nltk_data.zip` <= 5 MB.
- Don't store full token lists; store counts, top-N lists (N <= 25) and sentence texts once.
- Pyodide core and packages load from the jsDelivr CDN, not from our deploy, so they don't count against our deploy size (but they do count toward first-load time).
- The build prints a size report and fails if a budget is exceeded.

## Deeper reference
- [`knowledge/build-pipeline-engineer/size-budget.md`](../../../knowledge/build-pipeline-engineer/size-budget.md)

## Sources
- https://docs.netlify.com/build/caching/caching-overview/
- https://developer.mozilla.org/en-US/docs/Web/Performance
