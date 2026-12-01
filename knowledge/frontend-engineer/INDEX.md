# Knowledge: frontend-engineer (Felix)

Read this index first. Notes are condensed from MDN Web Docs (from the `mdn/content` source), the Chart.js docs (`chartjs/Chart.js/docs`), and the Pyodide docs, with links.

| Note | Read when |
|---|---|
| [static-site.md](static-site.md) | **Always first.** File layout, ES modules, fetch, hash routing, safe rendering |
| [web-workers.md](web-workers.md) | Talking to the Pyodide worker from the page |
| [chartjs.md](chartjs.md) | Building charts |
| [accessibility.md](accessibility.md) | Semantic HTML, live regions, chart alternatives |
| [caching.md](caching.md) | Cache headers, lazy loading, keeping the first view fast |

Inputs you build against:
- The contract: `docs/plan.md` §4 (JSON), §5 (worker/client), §6 (views, routes, badges, `data-testid` list)
- Data shape: `../build-pipeline-engineer/json-schema-contract.md`; fixtures in `tests/fixtures/site_data/`
- Design: `docs/design/ui-spec.md` (wireframes, chart specs, tokens, labels); background in `../ux-dataviz-designer/chart-design.md`
- Worker protocol: `../pyodide-engineer/web-worker.md`
- Peer review of your views: `docs/reviews/ux-dataviz-designer-on-frontend-engineer.md`
