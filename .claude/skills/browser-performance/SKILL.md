---
name: browser-performance
description: "Performance of the static site and the Pyodide live mode: lazy loading, caching, payload sizes, first-load cost. Use when adding assets, wiring Pyodide or reviewing load times."
user-invocable: false
---

# Browser performance

- Library, Text detail, About and Resources must not load Pyodide. The Analyze view imports `pyodide-client.js` and calls `warmUp()` when it opens (worker created on demand).
- Expect a one-time Pyodide + nltk download of several MB from jsDelivr plus our 191 KB `nltk_data.zip`; cold start measured 4.7 s in headless Chrome (3.2 s in Node). Show progress stages.
- Cache: Netlify's default `Cache-Control: public, max-age=0, must-revalidate` is fine for HTML/JSON; content-hashed assets can be `max-age=31536000, immutable`.
- Chart.js: pass pre-parsed data and `parsing: false`, `animation: false` for big series.
- Measure with Lighthouse on a deploy preview; performance score >= 90 on the Library view.

## Deeper reference
- [`knowledge/frontend-engineer/caching.md`](../../../knowledge/frontend-engineer/caching.md)
- [`knowledge/qa-test-engineer/performance.md`](../../../knowledge/qa-test-engineer/performance.md)

## Sources
- https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Lazy_loading
- https://www.chartjs.org/docs/latest/general/performance.html
