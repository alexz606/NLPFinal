# Performance checks

| Check | Target | How |
|---|---|---|
| Library view Lighthouse performance | ≥ 90 | Lighthouse on the deploy preview (headless Chrome at `/usr/bin/google-chrome` in the cloud sandbox, `--headless --no-sandbox`) |
| Library first load | ≤ 300 KB transferred | Playwright: sum `response.headers()['content-length']` or use the network panel |
| Pyodide not loaded outside Analyze | 0 requests to `cdn.jsdelivr.net/pyodide` on Library, Text detail, About, Resources | Playwright `page.on("request")` |
| First live analysis | ≤ 15 s on a cold cache in CI; show progress | Playwright timing |
| Data sizes | budgets in `../build-pipeline-engineer/size-budget.md` | build size report |

Reference timing (first build): cold load about 4.7 s in headless Chrome, about 3.2 s in Node; browsers on a slow network add download time on the first visit.

## Sources
- https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Lazy_loading
- https://www.chartjs.org/docs/latest/general/performance.html
- https://github.com/GoogleChrome/lighthouse
