# Knowledge: netlify-deploy-engineer (Nettie)

Read this index first. Notes are condensed from docs.netlify.com (fetched 2026-12-01; the `.md` versions of each page), with links.

| Note | Read when |
|---|---|
| [platform-limits.md](platform-limits.md) | **Always first.** What runs where: build, Functions, Edge, CDN |
| [python-at-build.md](python-at-build.md) | Python version, `requirements.txt`, how Netlify installs packages |
| [build-configuration.md](build-configuration.md) | Writing `netlify.toml`, build command, publish dir, contexts |
| [headers-caching.md](headers-caching.md) | Cache-Control defaults, custom headers |
| [deploy-previews.md](deploy-previews.md) | Per-PR preview deploys, how QA uses them, build troubleshooting |

Checklist before every release:
1. `netlify.toml` validates against the published schema.
2. The build log shows `PYTHON_VERSION` 3.13, `pip install -r requirements.txt` succeeded (including `nltk==3.9.4`, `spacy==3.8.18`, `en_core_web_sm` 3.8.0 and `jsonschema==4.26.0`), and the `nltk.data.find` guard printed `nltk_data OK`.
3. The build runs `pipeline.build`, `pipeline.evaluate` and `pipeline.bundle_pyodide`, and prints the data size report, under budget.
4. The deploy preview loads the Library, a Review and the Analyze view.
