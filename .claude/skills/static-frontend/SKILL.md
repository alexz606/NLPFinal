---
name: static-frontend
description: "Building the static site with plain HTML, CSS and ES modules (no framework, no server): views, fetching JSON, hash routing, rendering safely. Use when writing anything in site/."
user-invocable: false
---

# Static frontend

- Files: `site/index.html`, `site/app.js` (ES module), `site/styles.css`, `site/worker.mjs`. No build step required; optional Vite only if the team agrees.
- Views: Library (list from `index.json`), Review detail (`reviews/<id>.json`), Analyze your own review (Pyodide), About the model (`eval.json`).
- Routing with `location.hash` (`#/review/<id>`, `#/analyze`, `#/about`) so Netlify needs no redirects.
- Insert text with `textContent`, never `innerHTML`, for review or user text. displaCy HTML from the build is the only trusted HTML.
- Show loading, empty and error states for every fetch.

## Deeper reference
- [`knowledge/frontend-engineer/static-site.md`](../../../knowledge/frontend-engineer/static-site.md)

## Sources
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules
- https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
