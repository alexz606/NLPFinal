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
2. The build log shows `PYTHON_VERSION` 3.12, `pip install -r requirements.txt` succeeded, and `nltk==3.9.4`.
3. The build prints the data size report, under budget.
4. The deploy preview loads the Library, a Review and the Analyze view.
