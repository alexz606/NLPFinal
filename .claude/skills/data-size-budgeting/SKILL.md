---
name: data-size-budgeting
description: "Keeping generated JSON and browser downloads small: per-file budgets, what ships to the browser, compression. Use when adding data to site/ or Pyodide assets."
user-invocable: false
---

# Data size budgeting

- Budgets (enforced by `pipeline/build.py` and `tests/test_site_data.py`): `index.json` <= 100 KB, each `texts/<id>.json` <= 80 KB, total `site/data/` <= 5 MB. `site/pyodide/nltk_data.zip` <= 1 MB (enforced by `pipeline/bundle_pyodide.py`).
- Measured (first build): largest text `speech-2009-obama.json` 68.6 KB; whole `site/data/` about 352 KB; `nltk_data.zip` about 191 KB (English-only `punkt_tab`).
- Don't store full token lists; store counts, top-N lists (top words 25, section top words 5, collocations 10, entities 30 per group, noun phrases 25, aspects 20) and each sentence's text once.
- Pyodide core and packages load from the jsDelivr CDN, not from our deploy, so they don't count against our deploy size (but they do count toward first-load time).
- The build prints a size report and fails if a budget is exceeded.

## Deeper reference
- [`knowledge/build-pipeline-engineer/size-budget.md`](../../../knowledge/build-pipeline-engineer/size-budget.md)

## Sources
- https://docs.netlify.com/build/caching/caching-overview/
- https://developer.mozilla.org/en-US/docs/Web/Performance
