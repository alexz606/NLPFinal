---
name: python-packaging
description: "Python dependency pinning for the Netlify build: requirements.txt format, direct-URL wheels, PYTHON_VERSION. Use when adding, upgrading or debugging Python dependencies."
user-invocable: false
---

# Python packaging

- Pin with `==`: `nltk==3.9.4`, `spacy==3.8.18`, `jsonschema==4.26.0`, model wheel via a PEP 508 direct reference (`en_core_web_sm @ https://...en_core_web_sm-3.8.0-py3-none-any.whl`).
- NLTK is pinned to **3.9.4** because that is what Pyodide 314.0.8 ships; build and browser must match (verified: 3.10.4 fails in Pyodide on `os.geteuid`).
- Python version: `PYTHON_VERSION = "3.13"` in `netlify.toml` (local venv: 3.13.18). spaCy 3.8.18 and nltk 3.9.4 both run on it.
- `jsonschema` is a **runtime** build dependency (`pipeline/build.py` validates its output), so it lives in `requirements.txt`. `requirements-dev.txt` = `-r requirements.txt` + `pytest==9.2.0`.
- Netlify runs `pip install -r requirements.txt` automatically when the file is in the base directory.
- In this sandbox: never `pip install`; use the existing `.venv` (`. .venv/bin/activate`).

## Deeper reference
- [`knowledge/netlify-deploy-engineer/python-at-build.md`](../../../knowledge/netlify-deploy-engineer/python-at-build.md)
- [`knowledge/build-pipeline-engineer/requirements-pip.md`](../../../knowledge/build-pipeline-engineer/requirements-pip.md)

## Sources
- https://docs.netlify.com/build/configure-builds/manage-dependencies/
- https://pip.pypa.io/en/stable/reference/requirements-file-format/
