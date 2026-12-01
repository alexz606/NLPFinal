# Keeping the site fast

## What loads when
| View | Downloads |
|---|---|
| Library `#/` | `index.html`, `app.js`, `styles.css`, Chart.js (jsDelivr, `defer`), `data/index.json` |
| Text detail `#/text/<id>` | + `data/texts/<id>.json` |
| Analyze `#/analyze` | + `pyodide-client.js`, worker, Pyodide core (CDN), nltk + regex wheels (CDN), `pyodide/nltk_data.zip` (about 191 KB), `py/pipeline/files.json` + `*.py` |
| About `#/about` | + `data/eval.json`, `content/about.json` |
| Resources `#/resources` | + `content/resources.json` |

Pyodide is the heavy part: load it **only** on the Analyze view (MDN › Lazy loading: "dynamic `import()`" splits code so it loads on demand).

## HTTP caching
- Netlify default for our files: `Cache-Control: public, max-age=0, must-revalidate` (revalidate each time; cheap 304s).
- Our `netlify.toml` sets `max-age=300` on `/data/*` and `max-age=86400` on `/pyodide/*`, and nothing custom on `/py/*` (a long cache could pair a new `worker.mjs` with stale Python files). See `../netlify-deploy-engineer/headers-caching.md`.
- MDN: `immutable` means "the response will not be updated while it's fresh". Only use it for content-hashed filenames.
- Pyodide's CDN URLs contain the version, so the browser caches them across visits.

## Checks
- Lighthouse on the deploy preview: Library view performance ≥ 90.
- Library first load ≤ 300 KB transferred (excluding fonts if any).

## Sources
- https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Lazy_loading
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control
- https://docs.netlify.com/build/caching/caching-overview/
