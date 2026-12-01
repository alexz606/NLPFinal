---
name: static-frontend
description: "Building the static site with plain HTML, CSS and ES modules (no framework, no server): views, fetching JSON, hash routing, rendering safely. Use when writing anything in site/."
user-invocable: false
---

# Static frontend

- Files: `site/index.html`, `site/app.js` (router), `site/views/{library,text,analyze,about,resources}.js`, `site/lib/{data,dom,charts,panels}.js`, `site/styles.css`. No build step. `worker.mjs` and `pyodide-client.js` belong to pyodide-engineer.
- Routes (`location.hash`, so Netlify needs no redirects): Library `#/`, Text detail `#/text/<id>` (`data/texts/<id>.json`), Analyze your own `#/analyze` (Pyodide), About the model `#/about` (`eval.json` + `content/about.json`), Resources `#/resources` (`content/resources.json`); anything else shows a not-found message.
- Data base URL is `data/`; `?data=<relative path ending in />` overrides it for fixtures (`/site/?data=../tests/fixtures/site_data/#/`). Reject values with `:` or a leading `/`. All URLs relative.
- Built and live results render through the same `lib/panels.js`. Every panel has `data-source="nltk"|"spacy"|"nltk+spacy"` and a visible NLTK/spaCy badge; Analyze shows the `spacy-unavailable` panel.
- Insert text with `textContent` only (`lib/dom.js` helpers); `grep -rn innerHTML site` must find nothing.
- Keep the `data-testid` contract in `docs/plan.md` §6; QA's e2e tests depend on it. Show loading, empty and error states for every fetch.

## Deeper reference
- [`knowledge/frontend-engineer/static-site.md`](../../../knowledge/frontend-engineer/static-site.md)

## Sources
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules
- https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
