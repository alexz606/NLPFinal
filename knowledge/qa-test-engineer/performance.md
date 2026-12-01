# Performance checks

| Check | Target | How |
|---|---|---|
| Library view Lighthouse performance | ≥ 90 | Lighthouse on the deploy preview (Chromium at `/opt/pw-browsers/chromium` in the cloud sandbox, `--headless --no-sandbox`) |
| Library first load | ≤ 300 KB transferred | Playwright: sum `response.headers()['content-length']` or use the network panel |
| Pyodide not loaded outside Analyze | 0 requests to `cdn.jsdelivr.net/pyodide` on Library/Review/About | Playwright `page.on("request")` |
| First live analysis | ≤ 15 s on a cold cache in CI; show progress | Playwright timing |
| Data sizes | budgets in `../build-pipeline-engineer/size-budget.md` | build size report |

Reference timing: Pyodide + nltk + data + first analysis took about 3.7 s in Node on the sandbox (verified); browsers add download time on the first visit.

## Sources
- https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Lazy_loading
- https://www.chartjs.org/docs/latest/general/performance.html
- https://github.com/GoogleChrome/lighthouse
