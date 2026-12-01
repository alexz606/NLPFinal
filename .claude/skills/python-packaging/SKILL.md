---
name: python-packaging
description: "Python dependency pinning for the Netlify build: requirements.txt format, direct-URL wheels, runtime.txt, PYTHON_VERSION. Use when adding, upgrading or debugging Python dependencies."
user-invocable: false
---

# Python packaging

- Pin with `==`: `nltk==3.9.4`, `spacy==3.8.18`, model wheel via a PEP 508 direct reference (`name @ https://...whl`).
- NLTK is pinned to **3.9.4** because that is what Pyodide 314.0.8 ships; build and browser must match (verified: 3.10.4 fails in Pyodide on `os.geteuid`).
- Python version: `PYTHON_VERSION = "3.12"` in `netlify.toml` (or `runtime.txt` containing only `3.12`, no newline, no `python-` prefix). `runtime.txt` overrides `Pipfile`; `requirements.txt` overrides `Pipfile` dependencies.
- Netlify runs `pip install -r requirements.txt` automatically when the file is in the base directory.
- Dev-only tools (pytest, jsonschema) go in `requirements-dev.txt`, not in the build requirements.

## Deeper reference
- [`knowledge/netlify-deploy-engineer/python-at-build.md`](../../../knowledge/netlify-deploy-engineer/python-at-build.md)
- [`knowledge/build-pipeline-engineer/requirements-pip.md`](../../../knowledge/build-pipeline-engineer/requirements-pip.md)

## Sources
- https://docs.netlify.com/build/configure-builds/manage-dependencies/
- https://pip.pypa.io/en/stable/reference/requirements-file-format/
