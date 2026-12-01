---
name: browser-performance
description: "Performance of the static site and the Pyodide live mode: lazy loading, caching, payload sizes, first-load cost. Use when adding assets, wiring Pyodide or reviewing load times."
user-invocable: false
---

# Browser performance

- The Library and Review views must not load Pyodide. Load it only on the Analyze view (dynamic `import()` / worker creation on demand).
- Expect a one-time Pyodide + nltk + data download of several MB and ~4 s startup (verified ~3.7 s in Node); show progress.
- Cache: Netlify's default `Cache-Control: public, max-age=0, must-revalidate` is fine for HTML/JSON; content-hashed assets can be `max-age=31536000, immutable`.
- Chart.js: pass pre-parsed data and `parsing: false`, `animation: false` for big series.
- Measure with Lighthouse on a deploy preview; performance score >= 90 on the Library view.

## Deeper reference
- [`knowledge/frontend-engineer/caching.md`](../../../knowledge/frontend-engineer/caching.md)
- [`knowledge/qa-test-engineer/performance.md`](../../../knowledge/qa-test-engineer/performance.md)

## Sources
- https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Lazy_loading
- https://www.chartjs.org/docs/latest/general/performance.html
