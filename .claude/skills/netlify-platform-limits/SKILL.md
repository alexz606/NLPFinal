---
name: netlify-platform-limits
description: "What can run where on Netlify: build step (any Python), Functions (JS/TS/Go only, 60 s sync), Edge Functions (Deno, 50 ms CPU), static CDN. Use when deciding where a piece of work must run."
user-invocable: false
---

# Netlify platform limits

- Build: Ubuntu 24.04 image, any official Python 3 (`PYTHON_VERSION`), `pip install -r requirements.txt` automatic. **All NLTK and spaCy work over the dataset happens here.**
- Functions: TypeScript/JavaScript, and Go via the Lambda-compatible API. **No Python.** Limits: 1024 MB, 60 s sync, 15 min background, 6 MB buffered payload. Not used by this project.
- Edge Functions: Deno (TS/JS), 50 ms CPU per request, 512 MB, 20 MB bundle. Not used.
- CDN: serves `site/` as static files. Browser-side Python = Pyodide (NLTK only).
- Project rule: no outside servers or APIs; everything is built on and served by Netlify.

## Deeper reference
- [`knowledge/netlify-deploy-engineer/platform-limits.md`](../../../knowledge/netlify-deploy-engineer/platform-limits.md)

## Sources
- https://docs.netlify.com/build/configure-builds/available-software-at-build-time/
- https://docs.netlify.com/build/functions/configuration/
- https://docs.netlify.com/build/edge-functions/limits/
